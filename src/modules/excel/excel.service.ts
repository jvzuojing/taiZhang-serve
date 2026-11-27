import { BadRequestException, Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { LEDGER_META_MAP, LedgerColumn, LedgerMeta } from '@/common/config/ledger-meta';
import { AccessService } from '@/modules/access/access.service';
import { StdService } from '@/modules/std/std.service';
import { DetailService } from '@/modules/detail/detail.service';
import { DwsService } from '@/modules/dws/dws.service';
import { AdsService } from '@/modules/ads/ads.service';
import { IssueService } from '@/modules/issue/issue.service';
import { AuditService } from '@/modules/audit/audit.service';
import { AuditAction } from '@/modules/audit/entities/audit-log.entity';
import { BaseLedgerService } from '@/common/base/base-ledger.service';
import { BaseRecord } from '@/common/base/base-record.entity';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';
import { splitFields } from '@/common/utils/value.util';

/** 各模块用于判定“同一条记录”的字段 */
const MATCH_KEY: Record<string, string> = {
  access: 'sourceTable',
  std: 'stgEn',
  detail: 'odsEn',
  dws: 'enName',
  ads: 'adsEn',
};

@Injectable()
export class ExcelService {
  private readonly services: Record<string, BaseLedgerService<any>>;

  constructor(
    private readonly accessService: AccessService,
    private readonly stdService: StdService,
    private readonly detailService: DetailService,
    private readonly dwsService: DwsService,
    private readonly adsService: AdsService,
    private readonly issueService: IssueService,
    private readonly auditService: AuditService,
  ) {
    this.services = {
      access: accessService,
      std: stdService,
      detail: detailService,
      dws: dwsService,
      ads: adsService,
    };
  }

  private resolve(module: string): { meta: LedgerMeta; service: BaseLedgerService<any> } {
    const meta = LEDGER_META_MAP[module];
    const service = this.services[module];
    if (!meta || !service) throw new BadRequestException(`不支持的模块: ${module}`);
    return { meta, service };
  }

  /** 导出模块数据为 Excel */
  async export(module: string, query: any): Promise<{ buffer: Buffer; filename: string }> {
    const { meta, service } = this.resolve(module);
    const rows = await service.allForExport(query);
    const columns = meta.columns;

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(meta.name.slice(0, 28));
    sheet.columns = columns.map((c) => ({ header: c.label, key: c.key, width: c.width ? Math.max(12, Math.min(40, c.width / 6)) : 16 }));
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F0FA' } };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    rows.forEach((row) => {
      const record: Record<string, any> = {};
      columns.forEach((c) => {
        const v = (row as any)[c.key];
        record[c.key] =
          c.key === 'fieldsText' && Array.isArray((row as any).fields)
            ? (row as any).fields.map((f: any) => f.fieldName).join('，')
            : v === null || v === undefined
              ? ''
              : v;
      });
      sheet.addRow(record);
    });

    const buffer = (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
    const filename = `${meta.name}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return { buffer: Buffer.from(buffer), filename };
  }

  /** 下载导入模板 */
  async template(module: string): Promise<{ buffer: Buffer; filename: string }> {
    const { meta } = this.resolve(module);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('导入模板');
    sheet.columns = meta.columns.map((c) => ({
      header: c.label,
      key: c.key,
      width: Math.max(14, Math.min(36, (c.width || 100) / 6)),
    }));
    sheet.getRow(1).font = { bold: true };
    const example: Record<string, any> = {};
    meta.columns.forEach((c) => (example[c.key] = ''));
    example[MATCH_KEY[module]] = '（此列必填，用于匹配已有记录）';
    sheet.addRow(example);
    const buffer = (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
    return { buffer: Buffer.from(buffer), filename: `${meta.name}_导入模板.xlsx` };
  }

  /** 导入 Excel */
  async import(module: string, buffer: Buffer, user?: CurrentUserPayload) {
    const { meta, service } = this.resolve(module);
    const matchKey = MATCH_KEY[module];
    if (!matchKey) throw new BadRequestException('该模块不支持导入');

    let sheetRows: Record<string, any>[] = [];
    try {
      const wb = XLSX.read(buffer, { type: 'buffer', cellDates: false });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      sheetRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
    } catch {
      throw new BadRequestException('Excel 文件解析失败，请确认文件格式正确');
    }
    if (!sheetRows.length) throw new BadRequestException('Excel 中没有可导入的数据行');

    const labelToColumn = new Map<string, LedgerColumn>();
    meta.columns.forEach((c) => labelToColumn.set(c.label.trim(), c));
    // 同时支持用属性名做表头
    meta.columns.forEach((c) => labelToColumn.set(c.key, c));

    let created = 0;
    let updated = 0;
    const errors: string[] = [];

    for (let i = 0; i < sheetRows.length; i++) {
      const raw = sheetRows[i];
      const dto: any = {};
      Object.keys(raw).forEach((header) => {
        const col = labelToColumn.get(String(header).trim());
        if (!col) return;
        let value = raw[header];
        if (typeof value === 'string') value = value.trim();
        if (value === '' || value === null || value === undefined) return;
        dto[col.key] = col.type === 'number' ? value : String(value);
      });

      const matchValue = dto[matchKey];
      if (!matchValue) {
        errors.push(`第 ${i + 2} 行：缺少「${meta.columns.find((c) => c.key === matchKey)?.label}」，已跳过`);
        continue;
      }

      // 字段明细处理
      if (meta.module === 'access' && dto.fieldsText) {
        dto.fields = splitFields(dto.fieldsText);
      }

      try {
        const exist = await (service as any).repo.findOne({ where: { [matchKey]: matchValue } });
        if (exist) {
          await service.update(exist.id, dto, user, true);
          updated += 1;
        } else {
          await service.create(dto, user, true);
          created += 1;
        }
      } catch (e: any) {
        errors.push(`第 ${i + 2} 行：${e?.message || '导入失败'}`);
      }
    }

    await this.auditService.record({
      module,
      moduleName: meta.name,
      action: AuditAction.UPDATE,
      entityLabel: 'Excel 导入',
      user,
      changes: [
        {
          field: '',
          fieldLabel: 'Excel 批量导入',
          oldValue: '',
          newValue: `新增 ${created} 条，更新 ${updated} 条${errors.length ? `，失败 ${errors.length} 条` : ''}`,
        },
      ],
    });

    return { total: sheetRows.length, created, updated, failed: errors.length, errors: errors.slice(0, 50) };
  }

  /** 问题清单导出 */
  async exportIssues(query: any): Promise<{ buffer: Buffer; filename: string }> {
    const result = await this.issueService.page({ ...query, page: 1, pageSize: 20000 });
    const columns = [
      { key: 'title', label: '问题标题', width: 30 },
      { key: 'module', label: '所属模块', width: 16 },
      { key: 'tableName', label: '关联表名', width: 24 },
      { key: 'description', label: '问题描述', width: 40 },
      { key: 'source', label: '发现来源', width: 14 },
      { key: 'foundAt', label: '发现时间', width: 16 },
      { key: 'reporter', label: '反馈人', width: 12 },
      { key: 'owner', label: '处理人', width: 12 },
      { key: 'severity', label: '严重程度', width: 12 },
      { key: 'status', label: '处理状态', width: 12 },
      { key: 'solution', label: '处理方案', width: 40 },
      { key: 'resolvedAt', label: '解决时间', width: 16 },
    ];
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('问题清单');
    sheet.columns = columns;
    sheet.getRow(1).font = { bold: true };
    result.list.forEach((row: any) => {
      const record: Record<string, any> = {};
      columns.forEach((c) => (record[c.key] = row[c.key] ?? ''));
      sheet.addRow(record);
    });
    const buffer = (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
    return { buffer: Buffer.from(buffer), filename: `问题清单_${new Date().toISOString().slice(0, 10)}.xlsx` };
  }
}
