import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { BaseRecord } from './base-record.entity';
import { AuditService } from '@/modules/audit/audit.service';
import { AuditAction } from '@/modules/audit/entities/audit-log.entity';
import { LedgerMeta } from '@/common/config/ledger-meta';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';
import { normalizePage, PageQuery, PageResult } from '@/common/dto/query.dto';
import { isSameValue, toStr } from '@/common/utils/value.util';

function stripUndefined<T extends object>(obj: T): Partial<T> {
  const out: any = {};
  Object.keys(obj || {}).forEach((k) => {
    if ((obj as any)[k] !== undefined) out[k] = (obj as any)[k];
  });
  return out;
}

/**
 * 台账通用服务：统一分页查询、增删改，并自动写入字段级变更留痕。
 * 子类只需注入仓库与元数据即可获得完整 CRUD 能力。
 */
export abstract class BaseLedgerService<T extends BaseRecord> {
  protected constructor(
    protected readonly repo: Repository<T>,
    protected readonly audit: AuditService,
    protected readonly meta: LedgerMeta,
  ) {}

  protected get searchColumns() {
    return this.meta.columns.filter((c) => c.searchable);
  }

  protected get filterColumns() {
    return this.meta.columns.filter((c) => c.filterable);
  }

  protected labelOf(entity: any): string {
    return toStr(entity?.[this.meta.labelKey]) || `#${entity?.id ?? ''}`;
  }

  /** 子类可覆盖：对入参做预处理（如拆分字段明细） */
  protected prepare(dto: any): any {
    return dto;
  }

  /** 子类可覆盖：保存前钩子 */
  protected async beforeSave(_entity: T, _dto: any): Promise<void> {
    /* noop */
  }

  protected applyFilters(qb: any, query: PageQuery): void {
    const kw = (query.keyword || '').trim();
    if (kw && this.searchColumns.length) {
      const ors = this.searchColumns.map((c) => `t.${c.key} ILIKE :kw`).join(' OR ');
      qb.andWhere(`(${ors})`, { kw: `%${kw}%` });
    }
    for (const c of this.filterColumns) {
      const v = query[c.key];
      if (v !== undefined && v !== null && v !== '') {
        qb.andWhere(`t.${c.key} = :f_${c.key}`, { [`f_${c.key}`]: v });
      }
    }
    if (query.startDate) qb.andWhere('t.createdAt >= :sd', { sd: `${query.startDate} 00:00:00` });
    if (query.endDate) qb.andWhere('t.createdAt <= :ed', { ed: `${query.endDate} 23:59:59` });
  }

  protected buildQuery(query: PageQuery) {
    const qb = this.repo.createQueryBuilder('t');
    this.applyFilters(qb, query);
    const sortKey = this.meta.columns.some((c) => c.key === query.sortBy) ? query.sortBy : 'id';
    qb.orderBy(`t.${sortKey}`, query.sortOrder === 'ASC' ? 'ASC' : 'DESC');
    return qb;
  }

  async page(query: PageQuery): Promise<PageResult<T>> {
    const { page, pageSize, skip, take } = normalizePage(query);
    const [list, total] = await this.buildQuery(query).skip(skip).take(take).getManyAndCount();
    return { list, total, page, pageSize };
  }

  /** 导出用：不分页取全量（上限 20000 条） */
  async allForExport(query: PageQuery): Promise<T[]> {
    return this.buildQuery(query).take(20000).getMany();
  }

  async findOne(id: number): Promise<T> {
    const entity = await this.repo.findOne({ where: { id } as any });
    if (!entity) throw new NotFoundException('记录不存在或已被删除');
    return entity;
  }

  async create(dto: any, user?: CurrentUserPayload, silent = false): Promise<T> {
    const entity = this.repo.create(this.prepare(dto) as any) as unknown as T;
    await this.beforeSave(entity as T, dto);
    const saved = await this.repo.save(entity as any);
    if (!silent) {
      const changes = this.meta.columns
        .filter((c) => !isEmpty((saved as any)[c.key]))
        .map((c) => ({ field: c.key, fieldLabel: c.label, oldValue: '', newValue: toStr((saved as any)[c.key]) }));
      await this.audit.record({
        module: this.meta.module,
        moduleName: this.meta.name,
        action: AuditAction.CREATE,
        entityId: saved.id,
        entityLabel: this.labelOf(saved),
        user,
        changes,
      });
    }
    return saved;
  }

  async update(id: number, dto: any, user?: CurrentUserPayload, silent = false): Promise<T> {
    const before = await this.findOne(id);
    const merged = this.repo.merge(before, stripUndefined(this.prepare(dto)) as any);
    await this.beforeSave(merged as T, dto);
    const saved = await this.repo.save(merged as any);
    if (!silent) await this.auditUpdate(before, saved, user);
    return saved;
  }

  /** 手工补一条留痕（用于子表字段变更等场景） */
  protected async recordChanges(
    entityId: number,
    entityLabel: string,
    changes: { field: string; fieldLabel: string; oldValue?: string; newValue?: string }[],
    user?: CurrentUserPayload,
  ) {
    if (!changes.length) return;
    await this.audit.record({
      module: this.meta.module,
      moduleName: this.meta.name,
      action: AuditAction.UPDATE,
      entityId,
      entityLabel,
      user,
      changes,
    });
  }

  protected async auditUpdate(before: T, after: T, user?: CurrentUserPayload): Promise<void> {
    const changes = this.meta.columns
      .map((c) => ({
        field: c.key,
        fieldLabel: c.label,
        oldValue: toStr((before as any)[c.key]),
        newValue: toStr((after as any)[c.key]),
        changed: !isSameValue((before as any)[c.key], (after as any)[c.key]),
      }))
      .filter((c) => c.changed)
      .map(({ changed, ...rest }) => rest);
    await this.recordChanges(after.id, this.labelOf(after), changes, user);
  }

  async remove(id: number, user?: CurrentUserPayload, silent = false): Promise<boolean> {
    const before = await this.findOne(id);
    await this.repo.remove(before);
    if (!silent) {
      await this.audit.record({
        module: this.meta.module,
        moduleName: this.meta.name,
        action: AuditAction.DELETE,
        entityId: id,
        entityLabel: this.labelOf(before),
        user,
        changes: [{ field: '', fieldLabel: '删除记录', oldValue: this.labelOf(before), newValue: '' }],
      });
    }
    return true;
  }

  async removeMany(ids: number[], user?: CurrentUserPayload): Promise<number> {
    let count = 0;
    for (const id of ids) {
      try {
        await this.remove(id, user);
        count += 1;
      } catch {
        /* 跳过不存在记录 */
      }
    }
    return count;
  }
}

function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === '';
}
