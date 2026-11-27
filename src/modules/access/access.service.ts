import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { AccessLedger } from './entities/access-ledger.entity';
import { AccessLedgerField } from './entities/access-ledger-field.entity';
import { BaseLedgerService } from '@/common/base/base-ledger.service';
import { AuditService } from '@/modules/audit/audit.service';
import { ACCESS_META } from '@/common/config/ledger-meta';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';
import { splitFields } from '@/common/utils/value.util';

@Injectable()
export class AccessService extends BaseLedgerService<AccessLedger> {
  constructor(
    @InjectRepository(AccessLedger)
    repo: Repository<AccessLedger>,
    @InjectRepository(AccessLedgerField)
    private readonly fieldRepo: Repository<AccessLedgerField>,
    audit: AuditService,
  ) {
    super(repo, audit, ACCESS_META);
  }

  /** 从入参解析字段名列表；未提供则返回 null 表示不改动 */
  private fieldNamesOf(dto: any): string[] | null {
    if (Array.isArray(dto?.fields)) {
      return dto.fields
        .map((f: any) => (typeof f === 'string' ? f : f?.fieldName))
        .map((s: any) => String(s ?? '').trim())
        .filter(Boolean);
    }
    if (typeof dto?.fieldsText === 'string') return splitFields(dto.fieldsText);
    return null;
  }

  protected prepare(dto: any): any {
    const data = { ...dto };
    delete data.fields;
    const names = this.fieldNamesOf(dto);
    if (names) {
      data.fieldsText = names.join('，');
      data.fieldCount = names.length;
    }
    return data;
  }

  private async saveFields(ledgerId: number, names: string[]) {
    await this.fieldRepo.delete({ ledgerId });
    if (!names.length) return;
    await this.fieldRepo.save(
      names.map((n, i) => this.fieldRepo.create({ ledgerId, seq: i + 1, fieldName: n })),
    );
  }

  private async recordFieldDiff(
    ledgerId: number,
    label: string,
    oldNames: string[],
    newNames: string[],
    user?: CurrentUserPayload,
  ) {
    const changes: { field: string; fieldLabel: string; oldValue?: string; newValue?: string }[] = [];
    const added = newNames.filter((n) => !oldNames.includes(n));
    const removed = oldNames.filter((n) => !newNames.includes(n));
    added.slice(0, 100).forEach((n) => changes.push({ field: '', fieldLabel: '新增字段', newValue: n }));
    removed.slice(0, 100).forEach((n) => changes.push({ field: '', fieldLabel: '删除字段', oldValue: n }));
    await this.recordChanges(ledgerId, label, changes, user);
  }

  async findOne(id: number): Promise<AccessLedger> {
    const entity = await super.findOne(id);
    const fields = await this.fieldRepo.find({ where: { ledgerId: id }, order: { seq: 'ASC' } });
    return Object.assign(entity, { fields }) as AccessLedger;
  }

  async create(dto: any, user?: CurrentUserPayload, silent = false): Promise<AccessLedger> {
    const saved = await super.create(dto, user, silent);
    const names = this.fieldNamesOf(dto) || [];
    if (names.length) await this.saveFields(saved.id, names);
    return saved;
  }

  async update(id: number, dto: any, user?: CurrentUserPayload, silent = false): Promise<AccessLedger> {
    const names = this.fieldNamesOf(dto);
    const oldNames = names
      ? (await this.fieldRepo.find({ where: { ledgerId: id }, order: { seq: 'ASC' } })).map((f) => f.fieldName)
      : [];
    const saved = await super.update(id, dto, user, silent);
    if (names) {
      await this.saveFields(id, names);
      if (!silent) await this.recordFieldDiff(id, this.labelOf(saved), oldNames, names, user);
    }
    return saved;
  }

  /** 按字段名反查：哪些接入表包含该字段 */
  async searchTablesByFieldName(fieldName: string) {
    if (!fieldName) return [];
    const rows = await this.fieldRepo.find({
      where: { fieldName: Like(`%${fieldName}%`) },
      relations: ['ledger'],
      take: 200,
      order: { id: 'ASC' },
    });
    return rows.map((r) => ({
      ledgerId: r.ledgerId,
      fieldName: r.fieldName,
      sourceTable: r.ledger?.sourceTable,
      tableComment: r.ledger?.tableComment,
      sourceDept: r.ledger?.sourceDept,
      owner: r.ledger?.owner,
    }));
  }
}
