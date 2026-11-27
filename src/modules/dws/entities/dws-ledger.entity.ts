import { Column, Entity, OneToMany } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';
import { DwsLedgerField } from './dws-ledger-field.entity';

/** 汇总层台账（DWS 求全求准，表级） */
@Entity('ledger_dws')
export class DwsLedger extends BaseRecord {
  @Column({ name: 'cn_name', length: 255, nullable: true })
  cnName: string;

  @Column({ name: 'en_name', length: 255, nullable: true })
  enName: string;

  @Column({ name: 'source_table_cn', length: 255, nullable: true })
  sourceTableCn: string;

  @Column({ name: 'source_table_en', length: 255, nullable: true })
  sourceTableEn: string;

  @Column({ name: 'source_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  sourceVolume: string;

  @Column({ name: 'field_count', type: 'int', default: 0 })
  fieldCount: number;

  @Column({ name: 'remark', type: 'text', nullable: true })
  remark: string;

  @OneToMany(() => DwsLedgerField, (f) => f.ledger, { cascade: true })
  fields: DwsLedgerField[];
}
