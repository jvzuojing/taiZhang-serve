import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';
import { DwsLedger } from './dws-ledger.entity';

/** 汇总层台账 - 字段明细行 */
@Entity('ledger_dws_field')
@Index(['ledgerId'])
export class DwsLedgerField extends BaseRecord {
  @Column({ name: 'ledger_id', type: 'int' })
  ledgerId: number;

  @Column({ name: 'seq', type: 'int', default: 0 })
  seq: number;

  @Column({ name: 'field_name', length: 128, nullable: true })
  fieldName: string;

  @Column({ name: 'field_cn', length: 255, nullable: true })
  fieldCn: string;

  /** 属性特点 */
  @Column({ name: 'attr_feature', length: 128, nullable: true })
  attrFeature: string;

  /** 属性推荐算法 */
  @Column({ name: 'recommend_algo', length: 255, nullable: true })
  recommendAlgo: string;

  /** 解决策略 */
  @Column({ name: 'solution', length: 255, nullable: true })
  solution: string;

  /** 公安核验数据校验 */
  @Column({ name: 'police_check', length: 255, nullable: true })
  policeCheck: string;

  @ManyToOne(() => DwsLedger, (l) => l.fields, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ledger_id' })
  ledger: DwsLedger;
}
