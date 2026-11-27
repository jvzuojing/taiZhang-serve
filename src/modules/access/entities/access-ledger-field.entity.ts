import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';
import { AccessLedger } from './access-ledger.entity';

/** 数据接入台账 - 字段明细行 */
@Entity('ledger_access_field')
@Index(['ledgerId'])
export class AccessLedgerField extends BaseRecord {
  @Column({ name: 'ledger_id', type: 'int' })
  ledgerId: number;

  @Column({ name: 'seq', type: 'int', default: 0 })
  seq: number;

  @Column({ name: 'field_name', length: 255 })
  fieldName: string;

  @ManyToOne(() => AccessLedger, (l) => l.fields, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ledger_id' })
  ledger: AccessLedger;
}
