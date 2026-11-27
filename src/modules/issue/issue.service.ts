import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IssueLog } from './entities/issue-log.entity';
import { AuditService } from '@/modules/audit/audit.service';
import { AuditAction } from '@/modules/audit/entities/audit-log.entity';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';
import { normalizePage, PageQuery, PageResult } from '@/common/dto/query.dto';
import { isSameValue, toStr } from '@/common/utils/value.util';

const ISSUE_COLUMNS: { key: keyof IssueLog; label: string }[] = [
  { key: 'title', label: '问题标题' },
  { key: 'module', label: '所属模块' },
  { key: 'tableName', label: '关联表名' },
  { key: 'description', label: '问题描述' },
  { key: 'source', label: '发现来源' },
  { key: 'foundAt', label: '发现时间' },
  { key: 'reporter', label: '反馈人' },
  { key: 'owner', label: '处理人' },
  { key: 'severity', label: '严重程度' },
  { key: 'status', label: '处理状态' },
  { key: 'solution', label: '处理方案' },
  { key: 'resolvedAt', label: '解决时间' },
];

@Injectable()
export class IssueService {
  constructor(
    @InjectRepository(IssueLog) private readonly repo: Repository<IssueLog>,
    private readonly audit: AuditService,
  ) {}

  private async record(action: AuditAction, entity: IssueLog, user: CurrentUserPayload | undefined, changes: any[]) {
    await this.audit.record({
      module: 'issue',
      moduleName: '问题清单',
      action,
      entityId: entity.id,
      entityLabel: entity.title,
      user,
      changes,
    });
  }

  async page(query: PageQuery): Promise<PageResult<IssueLog>> {
    const { page, pageSize, skip, take } = normalizePage(query);
    const qb = this.repo.createQueryBuilder('t').orderBy('t.id', 'DESC');
    if (query.keyword) {
      qb.andWhere('(t.title ILIKE :kw OR t.tableName ILIKE :kw OR t.description ILIKE :kw)', {
        kw: `%${query.keyword}%`,
      });
    }
    if (query.module) qb.andWhere('t.module = :module', { module: query.module });
    if (query.status) qb.andWhere('t.status = :status', { status: query.status });
    if (query.severity) qb.andWhere('t.severity = :severity', { severity: query.severity });
    if (query.owner) qb.andWhere('t.owner = :owner', { owner: query.owner });
    const [list, total] = await qb.skip(skip).take(take).getManyAndCount();
    return { list, total, page, pageSize };
  }

  async findOne(id: number): Promise<IssueLog> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException('问题记录不存在');
    return entity;
  }

  async create(dto: any, user?: CurrentUserPayload): Promise<IssueLog> {
    const entity = this.repo.create(dto as any) as unknown as IssueLog;
    const saved = await this.repo.save(entity);
    await this.record(
      AuditAction.CREATE,
      saved,
      user,
      ISSUE_COLUMNS.filter((c) => toStr((saved as any)[c.key]) !== '').map((c) => ({
        field: c.key as string,
        fieldLabel: c.label,
        oldValue: '',
        newValue: toStr((saved as any)[c.key]),
      })),
    );
    return saved;
  }

  async update(id: number, dto: any, user?: CurrentUserPayload): Promise<IssueLog> {
    const before = await this.findOne(id);
    const merged = this.repo.merge(before, dto);
    const saved = await this.repo.save(merged);
    const changes = ISSUE_COLUMNS.filter((c) => !isSameValue((before as any)[c.key], (saved as any)[c.key])).map(
      (c) => ({
        field: c.key as string,
        fieldLabel: c.label,
        oldValue: toStr((before as any)[c.key]),
        newValue: toStr((saved as any)[c.key]),
      }),
    );
    await this.record(AuditAction.UPDATE, saved, user, changes);
    return saved;
  }

  async remove(id: number, user?: CurrentUserPayload): Promise<boolean> {
    const before = await this.findOne(id);
    await this.repo.remove(before);
    await this.record(AuditAction.DELETE, before, user, [
      { field: '', fieldLabel: '删除问题记录', oldValue: before.title, newValue: '' },
    ]);
    return true;
  }

  async removeMany(ids: number[], user?: CurrentUserPayload): Promise<number> {
    let count = 0;
    for (const id of ids || []) {
      try {
        await this.remove(id, user);
        count += 1;
      } catch {
        /* ignore */
      }
    }
    return count;
  }

  async stats() {
    const rows = await this.repo
      .createQueryBuilder('t')
      .select('t.status', 'status')
      .addSelect('COUNT(1)', 'total')
      .groupBy('t.status')
      .getRawMany();
    return rows.map((r) => ({ status: r.status, total: Number(r.total) }));
  }
}
