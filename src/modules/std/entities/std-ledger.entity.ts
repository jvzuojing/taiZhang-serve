import { Column, Entity } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';

/** 标准层台账（STG → ODS → ERR） */
@Entity('ledger_std')
export class StdLedger extends BaseRecord {
  @Column({ name: 'seq', type: 'int', nullable: true })
  seq: number;

  @Column({ name: 'stg_en', length: 255, nullable: true })
  stgEn: string;

  @Column({ name: 'stg_cn', length: 255, nullable: true })
  stgCn: string;

  @Column({ name: 'ods_en', length: 255, nullable: true })
  odsEn: string;

  @Column({ name: 'ods_cn', length: 255, nullable: true })
  odsCn: string;

  @Column({ name: 'err_en', length: 255, nullable: true })
  errEn: string;

  @Column({ name: 'stg_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  stgVolume: string;

  @Column({ name: 'ods_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  odsVolume: string;

  @Column({ name: 'err_volume', length: 128, nullable: true })
  errVolume: string;

  @Column({ name: 'dev_date', length: 64, nullable: true })
  devDate: string;

  @Column({ name: 'unclean_reason', length: 255, nullable: true })
  uncleanReason: string;

  @Column({ name: 'md_id_rule', length: 255, nullable: true })
  mdIdRule: string;

  @Column({ name: 'owner', length: 64, nullable: true })
  owner: string;

  @Column({ name: 'remark', type: 'text', nullable: true })
  remark: string;
}
