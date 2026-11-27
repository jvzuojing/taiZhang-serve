import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DwsLedger } from './entities/dws-ledger.entity';
import { DwsLedgerField } from './entities/dws-ledger-field.entity';
import { BaseLedgerService } from '@/common/base/base-ledger.service';
import { AuditService } from '@/modules/audit/audit.service';
import { DWS_META } from '@/common/config/ledger-meta';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';

export interface DwsFieldDto {
  fieldName?: string;
  fieldCn?: string;
  attrFeature?: string;
  recommendAlgo?: string;
  solution?: string;
  policeCheck?: string;
}

@Injectable()
export class DwsService extends BaseLedgerService<DwsLedger> {
  constructor(
    @InjectRepository(DwsLedger)
    repo: Repository<DwsLedger>,
    @InjectRepository(DwsLedgerField)
    private readonly fieldRepo: Repository<DwsLedgerField>,
    audit: AuditService,
  ) {
    super(repo, audit, DWS_META);
  }

  private fieldListOf(dto: any): DwsFieldDto[] | null {
    if (!Array.isArray(dto?.fields)) return null;
    return dto.fields
      .map((f: any) => this.normalizeField(f))
      .filter((f: DwsFieldDto) => f.fieldName || f.fieldCn);
  }

  private normalizeField(f: any): DwsFieldDto {
    if (typeof f === 'string') return { fieldName: f.trim() };
    return {
      fieldName: (f?.fieldName ?? '').toString().trim(),
      fieldCn: (f?.fieldCn ?? '').toString().trim(),
      attrFeature: (f?.attrFeature ?? '').toString().trim(),
      recommendAlgo: (f?.recommendAlgo ?? '').toString().trim(),
      solution: (f?.solution ?? '').toString().trim(),
      policeCheck: (f?.policeCheck ?? '').toString().trim(),
    };
  }

  protected prepare(dto: any): any {
    const data = { ...dto };
    delete data.fields;
    const list = this.fieldListOf(dto);
    if (list) data.fieldCount = list.length;
    return data;
  }

  private async saveFields(ledgerId: number, list: DwsFieldDto[]) {
    await this.fieldRepo.delete({ ledgerId });
    if (!list.length) return;
    await this.fieldRepo.save(
      list.map((f, i) => this.fieldRepo.create({ ...f, ledgerId, seq: i + 1 })),
    );
  }

  private async recordFieldDiff(
    ledgerId: number,
    label: string,
    oldList: DwsFieldDto[],
    newList: DwsFieldDto[],
    user?: CurrentUserPayload,
  ) {
    const key = (f: DwsFieldDto) => f.fieldName || f.fieldCn || '';
    const oldMap = new Map(oldList.map((f) => [key(f), f]));
    const newMap = new Map(newList.map((f) => [key(f), f]));
    const changes: { field: string; fieldLabel: string; oldValue?: string; newValue?: string }[] = [];

    newList.forEach((f) => {
      const k = key(f);
      const old = oldMap.get(k);
      if (!old) {
        changes.push({ field: k, fieldLabel: '新增字段', newValue: `${f.fieldName || ''} ${f.fieldCn || ''}`.trim() });
      } else if (
        old.fieldCn !== f.fieldCn ||
        old.attrFeature !== f.attrFeature ||
        old.recommendAlgo !== f.recommendAlgo ||
        old.solution !== f.solution ||
        old.policeCheck !== f.policeCheck
      ) {
        changes.push({
          field: k,
          fieldLabel: `修改字段(${k})`,
          oldValue: `中文描述:${old.fieldCn || ''}；属性特点:${old.attrFeature || ''}；解决策略:${old.solution || ''}`,
          newValue: `中文描述:${f.fieldCn || ''}；属性特点:${f.attrFeature || ''}；解决策略:${f.solution || ''}`,
        });
      }
    });
    oldList.forEach((f) => {
      const k = key(f);
      if (!newMap.has(k)) {
        changes.push({ field: k, fieldLabel: '删除字段', oldValue: `${f.fieldName || ''} ${f.fieldCn || ''}`.trim() });
      }
    });
    await this.recordChanges(ledgerId, label, changes.slice(0, 200), user);
  }

  async findOne(id: number): Promise<DwsLedger> {
    const entity = await super.findOne(id);
    const fields = await this.fieldRepo.find({ where: { ledgerId: id }, order: { seq: 'ASC' } });
    return Object.assign(entity, { fields }) as DwsLedger;
  }

  async create(dto: any, user?: CurrentUserPayload, silent = false): Promise<DwsLedger> {
    const saved = await super.create(dto, user, silent);
    const list = this.fieldListOf(dto) || [];
    if (list.length) await this.saveFields(saved.id, list);
    return saved;
  }

  async update(id: number, dto: any, user?: CurrentUserPayload, silent = false): Promise<DwsLedger> {
    const list = this.fieldListOf(dto);
    const oldList: DwsFieldDto[] = list
      ? (await this.fieldRepo.find({ where: { ledgerId: id }, order: { seq: 'ASC' } })).map((f) => ({
          fieldName: f.fieldName,
          fieldCn: f.fieldCn,
          attrFeature: f.attrFeature,
          recommendAlgo: f.recommendAlgo,
          solution: f.solution,
          policeCheck: f.policeCheck,
        }))
      : [];
    const saved = await super.update(id, dto, user, silent);
    if (list) {
      await this.saveFields(id, list);
      if (!silent) await this.recordFieldDiff(id, this.labelOf(saved), oldList, list, user);
    }
    return saved;
  }

  /** 按字段英文名/中文描述反查 */
  async searchByFieldName(name: string) {
    if (!name) return [];
    const qb = this.fieldRepo
      .createQueryBuilder('f')
      .leftJoinAndMapOne('f.ledger', DwsLedger, 'l', 'l.id = f.ledger_id')
      .where('f.fieldName ILIKE :n OR f.fieldCn ILIKE :n', { n: `%${name}%` })
      .orderBy('f.ledger_id', 'ASC')
      .take(300);
    const rows = await qb.getMany();
    return rows.map((r) => ({
      ledgerId: r.ledgerId,
      fieldName: r.fieldName,
      fieldCn: r.fieldCn,
      dwsCn: (r as any).ledger?.cnName,
      dwsEn: (r as any).ledger?.enName,
    }));
  }
}
