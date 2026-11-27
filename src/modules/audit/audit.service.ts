import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { AuditAction, AuditLog } from './entities/audit-log.entity';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';
import { truncate } from '@/common/utils/value.util';
import { normalizePage, PageQuery, PageResult } from '@/common/dto/query.dto';

export interface AuditChange {
  field: string;
  fieldLabel: string;
  oldValue?: string;
  newValue?: string;
}

export interface RecordAuditParams {
  module: string;
  moduleName: string;
  action: AuditAction;
  entityId?: number;
  entityLabel?: string;
  user?: CurrentUserPayload;
  changes: AuditChange[];
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repo: Repository<AuditLog>,
  ) {}

  /** 写入变更留痕 */
  async record(params: RecordAuditParams): Promise<void> {
    const rows = params.changes.map((c) =>
      this.repo.create({
        module: params.module,
        moduleName: params.moduleName,
        action: params.action,
        entityId: params.entityId,
        entityLabel: params.entityLabel,
        field: c.field,
        fieldLabel: c.fieldLabel,
        oldValue: truncate(c.oldValue ?? ''),
        newValue: truncate(c.newValue ?? ''),
        operatorId: params.user?.id,
        operatorName: params.user?.realName || params.user?.username,
      }),
    );
    if (rows.length === 0) return;
    await this.repo.save(rows, { chunk: 200 });
  }

  /** 变更历史查询 */
  async page(query: PageQuery): Promise<PageResult<AuditLog>> {
    const { page, pageSize, skip, take } = normalizePage(query);
    const qb = this.repo.createQueryBuilder('t').orderBy('t.id', 'DESC');

    if (query.module) qb.andWhere('t.module = :module', { module: query.module });
    if (query.action) qb.andWhere('t.action = :action', { action: query.action });
    if (query.entityId) qb.andWhere('t.entityId = :entityId', { entityId: Number(query.entityId) });
    if (query.operatorName) qb.andWhere('t.operatorName ILIKE :op', { op: `%${query.operatorName}%` });
    if (query.keyword) {
      qb.andWhere(
        '(t.entityLabel ILIKE :kw OR t.fieldLabel ILIKE :kw OR t.newValue ILIKE :kw OR t.oldValue ILIKE :kw)',
        { kw: `%${query.keyword}%` },
      );
    }
    if (query.startDate && query.endDate) {
      qb.andWhere('t.createdAt BETWEEN :s AND :e', {
        s: `${query.startDate} 00:00:00`,
        e: `${query.endDate} 23:59:59`,
      });
    } else if (query.startDate) {
      qb.andWhere('t.createdAt >= :s', { s: `${query.startDate} 00:00:00` });
    } else if (query.endDate) {
      qb.andWhere('t.createdAt <= :e', { e: `${query.endDate} 23:59:59` });
    }

    const [list, total] = await qb.skip(skip).take(take).getManyAndCount();
    return { list, total, page, pageSize };
  }

  /** 某个实体对象的变更历史 */
  async history(module: string, entityId: number): Promise<AuditLog[]> {
    return this.repo.find({
      where: { module, entityId: Number(entityId) },
      order: { id: 'DESC' },
      take: 500,
    });
  }

  async recent(limit = 10): Promise<AuditLog[]> {
    return this.repo.find({ order: { id: 'DESC' }, take: limit });
  }

  async countByModule(): Promise<{ module: string; moduleName: string; total: number }[]> {
    const rows = await this.repo
      .createQueryBuilder('t')
      .select('t.module', 'module')
      .addSelect('t.moduleName', 'moduleName')
      .addSelect('COUNT(1)', 'total')
      .groupBy('t.module')
      .addGroupBy('t.moduleName')
      .getRawMany();
    return rows.map((r) => ({ ...r, total: Number(r.total) }));
  }
}

export { Between, LessThanOrEqual, MoreThanOrEqual };
