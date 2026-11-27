import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MetricSnapshot } from './entities/metric-snapshot.entity';
import { LEDGER_META_MAP } from '@/common/config/ledger-meta';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';

/** 模块 → 台账物理表映射（白名单，防止 SQL 注入） */
const TABLE_MAP: Record<string, { table: string; labelColumn: string; ownerColumn?: string }> = {
  access: { table: 'ledger_access', labelColumn: 'source_table', ownerColumn: 'owner' },
  std: { table: 'ledger_std', labelColumn: 'stg_en', ownerColumn: 'owner' },
  detail: { table: 'ledger_detail', labelColumn: 'ods_en' },
  dws: { table: 'ledger_dws', labelColumn: 'en_name' },
  ads: { table: 'ledger_ads', labelColumn: 'ads_en' },
};

export interface BatchFillDto {
  module: string;
  snapshotDate: string;
  remark?: string;
  items: { entityId: number; label?: string; values: Record<string, number | string> }[];
}

@Injectable()
export class MetricService {
  constructor(
    @InjectRepository(MetricSnapshot) private readonly repo: Repository<MetricSnapshot>,
    private readonly dataSource: DataSource,
  ) {}

  private assertModule(module: string) {
    const conf = TABLE_MAP[module];
    const meta = LEDGER_META_MAP[module];
    if (!conf || !meta) throw new BadRequestException(`不支持的模块: ${module}`);
    return { conf, meta };
  }

  /** 批量填报页：列出需要填报的台账行 + 各指标最新值 */
  async targets(module: string, query: any) {
    const { conf, meta } = this.assertModule(module);
    const params: any[] = [];
    let sql = `SELECT id, ${conf.labelColumn} AS label${conf.ownerColumn ? `, ${conf.ownerColumn} AS owner` : ', NULL AS owner'} FROM ${conf.table} WHERE 1=1`;
    if (query?.keyword) {
      params.push(`%${query.keyword}%`);
      sql += ` AND ${conf.labelColumn} ILIKE $${params.length}`;
    }
    if (query?.owner && conf.ownerColumn) {
      params.push(query.owner);
      sql += ` AND ${conf.ownerColumn} = $${params.length}`;
    }
    sql += ' ORDER BY id ASC LIMIT 1000';
    const entities: { id: number; label: string; owner: string }[] = await this.dataSource.query(sql, params);
    if (!entities.length) return { metrics: meta.metrics || [], list: [] };

    const ids = entities.map((e) => e.id);
    const snaps = await this.repo
      .createQueryBuilder('m')
      .where('m.module = :module', { module })
      .andWhere('m.entityId IN (:...ids)', { ids })
      .orderBy('m.snapshotDate', 'ASC')
      .getMany();

    const latest = new Map<string, MetricSnapshot>();
    const count = new Map<string, number>();
    snaps.forEach((s) => {
      const key = `${s.entityId}::${s.metricCode}`;
      latest.set(key, s);
      count.set(key, (count.get(key) || 0) + 1);
    });

    const list = entities.map((e) => {
      const values: Record<string, string> = {};
      const dates: Record<string, string> = {};
      (meta.metrics || []).forEach((m) => {
        const key = `${e.id}::${m.code}`;
        values[m.code] = latest.get(key)?.value ?? null;
        dates[m.code] = latest.get(key)?.snapshotDate ?? null;
      });
      return { ...e, values, dates, snapshotCount: (meta.metrics || []).reduce((acc, m) => acc + (count.get(`${e.id}::${m.code}`) || 0), 0) };
    });

    return { metrics: meta.metrics || [], list };
  }

  /** 批量写入指标快照 */
  async batchFill(dto: BatchFillDto, user?: CurrentUserPayload) {
    const { meta } = this.assertModule(dto.module);
    if (!dto.snapshotDate) throw new BadRequestException('快照日期必填');
    if (!Array.isArray(dto.items) || !dto.items.length) throw new BadRequestException('没有需要提交的数据');

    const rows: Partial<MetricSnapshot>[] = [];
    dto.items.forEach((item) => {
      Object.entries(item.values || {}).forEach(([code, value]) => {
        if (value === null || value === undefined || `${value}`.trim() === '') return;
        const metric = (meta.metrics || []).find((m) => m.code === code);
        if (!metric) return;
        rows.push({
          module: dto.module,
          entityId: item.entityId,
          entityLabel: item.label || '',
          metricCode: code,
          metricName: metric.name,
          snapshotDate: dto.snapshotDate,
          value: String(value),
          remark: dto.remark || '',
          createdBy: user?.realName || user?.username || '',
        });
      });
    });

    if (!rows.length) throw new BadRequestException('没有有效的填报值');
    await this.repo.upsert(rows, ['module', 'entityId', 'metricCode', 'snapshotDate']);
    return { saved: rows.length };
  }

  /** 单条快照写入（详情页补录） */
  async addOne(dto: any, user?: CurrentUserPayload) {
    const { meta } = this.assertModule(dto.module);
    const metric = (meta.metrics || []).find((m) => m.code === dto.metricCode);
    if (!metric) throw new BadRequestException('指标不存在');
    const row = this.repo.create({
      module: dto.module,
      entityId: Number(dto.entityId),
      entityLabel: dto.entityLabel || '',
      metricCode: dto.metricCode,
      metricName: metric.name,
      snapshotDate: dto.snapshotDate,
      value: dto.value === null || dto.value === undefined ? null : String(dto.value),
      remark: dto.remark || '',
      createdBy: user?.realName || user?.username || '',
    });
    await this.repo.upsert([row], ['module', 'entityId', 'metricCode', 'snapshotDate']);
    return row;
  }

  async removeSnapshot(id: number) {
    await this.repo.delete(id);
    return true;
  }

  /** 某条台账记录的指标趋势 */
  async trend(module: string, entityId: number) {
    const { meta } = this.assertModule(module);
    const snaps = await this.repo.find({
      where: { module, entityId: Number(entityId) },
      order: { snapshotDate: 'ASC', id: 'ASC' },
    });
    const metrics = (meta.metrics || []).map((m) => ({
      code: m.code,
      name: m.name,
      unit: m.unit || '',
      points: snaps
        .filter((s) => s.metricCode === m.code)
        .map((s) => ({ date: s.snapshotDate, value: s.value === null ? null : Number(s.value), id: s.id, remark: s.remark })),
    }));
    return { module, entityId: Number(entityId), metrics };
  }

  /** 快照明细列表 */
  async list(module: string, entityId: number) {
    return this.repo.find({
      where: { module, entityId: Number(entityId) },
      order: { snapshotDate: 'DESC', id: 'DESC' },
    });
  }

  /** 最近一次快照日期 */
  async latestDate(module: string): Promise<string | null> {
    const row = await this.repo
      .createQueryBuilder('m')
      .where('m.module = :module', { module })
      .orderBy('m.snapshotDate', 'DESC')
      .getOne();
    return row?.snapshotDate ?? null;
  }
}
