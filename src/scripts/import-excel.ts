/**
 * 台账 Excel 导入脚本
 *
 * 用法：
 *   npm run import:excel
 *   npm run import:excel -- "D:/数据治理/总览_治理_数据治理台账.xlsx"
 *
 * 说明：按“表头行 / 起始行 / 列字母 → 实体字段”的显式映射读取原始台账，
 * 幂等写入（同一匹配键存在则更新），并把多期数据量一并写入指标快照表。
 */
import 'reflect-metadata';
import * as path from 'path';
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '@/app.module';
import { AccessService } from '@/modules/access/access.service';
import { StdService } from '@/modules/std/std.service';
import { DetailService } from '@/modules/detail/detail.service';
import { DwsService } from '@/modules/dws/dws.service';
import { AdsService } from '@/modules/ads/ads.service';
import { MetricService } from '@/modules/metric/metric.service';
import { AuditService } from '@/modules/audit/audit.service';
import { AuditAction } from '@/modules/audit/entities/audit-log.entity';
import { LEDGER_META_MAP } from '@/common/config/ledger-meta';
import { splitFields } from '@/common/utils/value.util';

const logger = new Logger('ImportExcel');

/* ------------------------------------------------------------------ */
/* 工具函数                                                            */
/* ------------------------------------------------------------------ */

function colIdx(letter: string): number {
  let n = 0;
  for (const c of letter) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
}

function toStr(v: any): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\s+/g, ' ').trim();
  return s === '' ? null : s;
}

function toNum(v: any): string | null {
  const s = toStr(v);
  if (s === null) return null;
  const cleaned = s.replace(/,/g, '').replace(/[（）()].*$/, '');
  const m = cleaned.match(/^-?\d+(\.\d+)?/);
  return m ? m[0] : null;
}

/* ------------------------------------------------------------------ */
/* 各 Sheet 的列映射                                                    */
/* ------------------------------------------------------------------ */

interface SheetConf {
  /** Sheet 名称 */
  sheet: string;
  /** 表头所在行（1 基） */
  headerRow: number;
  /** 数据起始行（1 基） */
  dataRow: number;
  /** 模块标识 */
  module: string;
  /** 判定同一条记录的字段 */
  matchKey: string;
  /** 列字母 → 实体字段 */
  columns: Record<string, string>;
  /** 需要按数值清洗的实体字段 */
  numericKeys: string[];
  /** 指标快照：列字母 → 指标编码 + 快照日期 */
  metrics?: { col: string; code: string; date: string }[];
  /** 字段明细列（DWS） */
  fieldColumns?: Record<string, string>;
  /** 是否按主表列分组（DWS 合并单元格） */
  grouped?: boolean;
  /** 用作 entityLabel 的字段 */
  labelKey: string;
}

const CONFIGS: SheetConf[] = [
  {
    sheet: '数据接入台账',
    headerRow: 1,
    dataRow: 2,
    module: 'access',
    matchKey: 'sourceTable',
    labelKey: 'sourceTable',
    numericKeys: ['dataVolume', 'stgFieldCount', 'firstVolume', 'secondVolume'],
    columns: {
      A: 'topicDb',
      B: 'sourcePlatform',
      C: 'migrateStatus',
      D: 'sourceDept',
      E: 'sourceTable',
      F: 'tableComment',
      G: 'provideType',
      H: 'fieldsText',
      I: 'dataVolume',
      M: 'scheduleConfig',
      S: 'stgFieldCount',
      T: 'storageSize',
      U: 'peerVolume',
      V: 'updateCycle',
      W: 'updateMode',
      X: 'pushStatus',
      Y: 'updatedThisCycle',
      Z: 'dataUpdateTime',
      AA: 'updateFields',
      AB: 'remark',
      AC: 'dictIntegrity',
      AD: 'dictSupplemented',
      AE: 'accessMode',
      AF: 'firstVolume',
      AG: 'secondVolume',
      AH: 'isDictTable',
      AI: 'collectRequirement',
      AJ: 'dailyIncrement',
      AK: 'incrementFlagDesc',
      AL: 'primaryKey',
      AM: 'foreignKey',
      AN: 'singleDeadline',
      AO: 'owner',
    },
    metrics: [
      { col: 'J', code: 'preVolume', date: '2026-10-20' },
      { col: 'N', code: 'preVolume', date: '2025-06-12' },
      { col: 'O', code: 'preVolume', date: '2026-05-12' },
      { col: 'K', code: 'stgVolume', date: '2026-10-20' },
      { col: 'P', code: 'stgVolume', date: '2026-09-23' },
      { col: 'Q', code: 'stgVolume', date: '2026-10-23' },
    ],
  },
  {
    sheet: '标准层台账',
    headerRow: 1,
    dataRow: 2,
    module: 'std',
    matchKey: 'stgEn',
    labelKey: 'stgEn',
    numericKeys: ['seq', 'stgVolume', 'odsVolume'],
    columns: {
      A: 'seq',
      B: 'stgEn',
      C: 'stgCn',
      D: 'odsEn',
      E: 'errEn',
      F: 'odsCn',
      G: 'stgVolume',
      H: 'odsVolume',
      I: 'errVolume',
      J: 'devDate',
      K: 'uncleanReason',
      L: 'mdIdRule',
      M: 'remark',
      N: 'owner',
    },
    metrics: [
      { col: 'G', code: 'stgVolume', date: '2026-04-23' },
      { col: 'H', code: 'odsVolume', date: '2026-04-23' },
      { col: 'I', code: 'errVolume', date: '2026-04-23' },
    ],
  },
  {
    sheet: '明细层台账',
    headerRow: 2,
    dataRow: 3,
    module: 'detail',
    matchKey: 'odsEn',
    labelKey: 'odsEn',
    numericKeys: ['hiveVolume', 'dwdVolume', 'dwsVolume'],
    columns: {
      A: 'odsCn',
      B: 'odsEn',
      C: 'hiveVolume',
      D: 'isStream',
      E: 'dwdCn',
      F: 'dwdEn',
      G: 'dwdVolume',
      H: 'dwsEn',
      I: 'dwsVolume',
      J: 'lastUpdateTime',
      K: 'remark',
    },
  },
  {
    sheet: '汇总层台账(DWS求全求准)',
    headerRow: 1,
    dataRow: 2,
    module: 'dws',
    matchKey: 'enName',
    labelKey: 'enName',
    grouped: true,
    numericKeys: ['sourceVolume'],
    columns: {
      A: 'cnName',
      B: 'enName',
      I: 'sourceTableCn',
      J: 'sourceTableEn',
      K: 'sourceVolume',
    },
    fieldColumns: {
      C: 'fieldName',
      D: 'fieldCn',
      E: 'attrFeature',
      F: 'recommendAlgo',
      G: 'solution',
      H: 'policeCheck',
    },
  },
  {
    sheet: '主题层台账',
    headerRow: 2,
    dataRow: 3,
    module: 'ads',
    matchKey: 'adsEn',
    labelKey: 'adsEn',
    numericKeys: ['dwsVolume', 'adsVolume'],
    columns: {
      A: 'dwsCn',
      B: 'dwsEn',
      C: 'dwsVolume',
      D: 'extractDate',
      E: 'adsCn',
      F: 'adsEn',
      G: 'adsVolume',
      H: 'lastUpdateTime',
    },
  },
];

/* ------------------------------------------------------------------ */
/* 主流程                                                              */
/* ------------------------------------------------------------------ */

async function main() {
  const argPath = process.argv[2];
  const file =
    argPath ||
    process.env.LEDGER_EXCEL ||
    path.resolve(process.cwd(), '数据', '总览_治理_数据治理台账.xlsx');

  if (!fs.existsSync(file)) {
    logger.error(`未找到台账文件：${file}`);
    logger.error('请通过参数指定路径，例如：npm run import:excel -- "D:/数据治理/总览_治理_数据治理台账.xlsx"');
    process.exit(1);
  }

  logger.log(`读取台账文件：${file}`);
  const wb = XLSX.readFile(file);

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  const services: Record<string, any> = {
    access: app.get(AccessService),
    std: app.get(StdService),
    detail: app.get(DetailService),
    dws: app.get(DwsService),
    ads: app.get(AdsService),
  };
  const metricService = app.get(MetricService);
  const auditService = app.get(AuditService);

  const report: string[] = [];

  for (const conf of CONFIGS) {
    const sheet = wb.Sheets[conf.sheet];
    if (!sheet) {
      logger.warn(`跳过：找不到 Sheet「${conf.sheet}」`);
      continue;
    }
    const rows: any[][] = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: '',
      raw: false,
      blankrows: true,
    });
    const meta = LEDGER_META_MAP[conf.module];
    const service = services[conf.module];

    const dataRows = rows.slice(conf.dataRow - 1);
    let created = 0;
    let updated = 0;
    let skipped = 0;

    // 指标快照缓冲：date -> items
    const snapshotBuffers = new Map<string, { entityId: number; label: string; values: Record<string, any> }[]>();

    const pushSnapshot = (
      date: string,
      entityId: number,
      label: string,
      code: string,
      rawValue: any,
    ) => {
      const val = toNum(rawValue);
      if (val === null) return;
      if (!snapshotBuffers.has(date)) snapshotBuffers.set(date, []);
      const list = snapshotBuffers.get(date)!;
      let item = list.find((i) => i.entityId === entityId);
      if (!item) {
        item = { entityId, label, values: {} };
        list.push(item);
      }
      item.values[code] = val;
    };

    if (conf.grouped) {
      // 汇总层：按主表列分组，组内每行是一个字段
      let current: any = null;
      let currentFields: any[] = [];
      let currentRowIdx = 0;

      const flush = async () => {
        if (!current) return;
        const dto = { ...current, fields: currentFields };
        const res = await upsert(service, conf, dto);
        res.action === 'created' ? created++ : updated++;
        applyMetrics(conf, rows[currentRowIdx - 1], res.id, dto[conf.labelKey] || `#${res.id}`, pushSnapshot);
      };

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const cnName = toStr(row[colIdx('A')]);
        const enName = toStr(row[colIdx('B')]);
        if (cnName || enName) {
          await flush();
          current = buildDto(conf, row);
          currentFields = [];
          currentRowIdx = conf.dataRow + i;
        }
        if (!current) continue;
        const field = buildField(conf, row);
        if (field) currentFields.push(field);
      }
      await flush();
    } else {
      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const dto = buildDto(conf, row);
        const matchValue = dto[conf.matchKey];
        if (!matchValue) {
          skipped++;
          continue;
        }
        const res = await upsert(service, conf, dto);
        res.action === 'created' ? created++ : updated++;
        applyMetrics(conf, row, res.id, matchValue, pushSnapshot);
      }
    }

    // 写指标快照
    let snapshotCount = 0;
    for (const [date, items] of snapshotBuffers) {
      if (!items.length) continue;
      try {
        const r = await metricService.batchFill({ module: conf.module, snapshotDate: date, items, remark: '台账初始化导入' });
        snapshotCount += r.saved;
      } catch (e: any) {
        logger.warn(`指标快照写入失败（${conf.module} ${date}）：${e?.message}`);
      }
    }

    const line = `${meta.name}：新增 ${created} 条，更新 ${updated} 条，跳过 ${skipped} 条，指标快照 ${snapshotCount} 条`;
    logger.log(line);
    report.push(line);
  }

  await auditService.record({
    module: 'system',
    moduleName: '系统',
    action: AuditAction.UPDATE,
    entityLabel: 'Excel 台账初始化导入',
    changes: [
      {
        field: '',
        fieldLabel: 'Excel 台账初始化导入',
        oldValue: '',
        newValue: report.join('；'),
      },
    ],
  });

  await app.close();
  logger.log('导入完成：\n' + report.join('\n'));
  process.exit(0);
}

/** 按列映射构造 DTO */
function buildDto(conf: SheetConf, row: any[]): any {
  const dto: any = {};
  Object.entries(conf.columns).forEach(([letter, key]) => {
    const raw = row[colIdx(letter)];
    if (conf.numericKeys.includes(key)) {
      const n = toNum(raw);
      if (n !== null) dto[key] = n;
    } else {
      const s = toStr(raw);
      if (s !== null) dto[key] = s;
    }
  });
  // 数据接入：把表字段文本拆成字段明细
  if (conf.module === 'access' && dto.fieldsText) {
    dto.fields = splitFields(dto.fieldsText).map((f) => ({ fieldName: f }));
  }
  return dto;
}

/** 构造 DWS 字段明细 */
function buildField(conf: SheetConf, row: any[]): any | null {
  if (!conf.fieldColumns) return null;
  const field: any = {};
  Object.entries(conf.fieldColumns).forEach(([letter, key]) => {
    const s = toStr(row[colIdx(letter)]);
    if (s !== null) field[key] = s;
  });
  if (!field.fieldName && !field.fieldCn) return null;
  return field;
}

/** 幂等写入 */
async function upsert(service: any, conf: SheetConf, dto: any): Promise<{ action: string; id: number }> {
  const repo = (service as any).repo;
  const exist = await repo.findOne({ where: { [conf.matchKey]: dto[conf.matchKey] } });
  if (exist) {
    const saved = await service.update(exist.id, dto, undefined, true);
    return { action: 'updated', id: saved.id };
  }
  const saved = await service.create(dto, undefined, true);
  return { action: 'created', id: saved.id };
}

/** 写入该行携带的各期指标快照 */
function applyMetrics(
  conf: SheetConf,
  row: any[],
  entityId: number,
  label: string,
  push: (date: string, entityId: number, label: string, code: string, value: any) => void,
) {
  if (!conf.metrics) return;
  conf.metrics.forEach((m) => {
    push(m.date, entityId, label, m.code, row[colIdx(m.col)]);
  });
}

main().catch((e) => {
  logger.error(e?.stack || e?.message || String(e));
  process.exit(1);
});
