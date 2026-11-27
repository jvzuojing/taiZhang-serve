import { Column, Entity } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';

/** 明细层台账（ODS → DWD → DWS） */
@Entity('ledger_detail')
export class DetailLedger extends BaseRecord {
  @Column({ name: 'ods_cn', length: 255, nullable: true })
  odsCn: string;

  @Column({ name: 'ods_en', length: 255, nullable: true })
  odsEn: string;

  @Column({ name: 'hive_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  hiveVolume: string;

  @Column({ name: 'is_stream', length: 32, nullable: true })
  isStream: string;

  @Column({ name: 'dwd_cn', length: 255, nullable: true })
  dwdCn: string;

  @Column({ name: 'dwd_en', length: 255, nullable: true })
  dwdEn: string;

  @Column({ name: 'dwd_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  dwdVolume: string;

  @Column({ name: 'dws_en', length: 255, nullable: true })
  dwsEn: string;

  @Column({ name: 'dws_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  dwsVolume: string;

  @Column({ name: 'last_update_time', length: 64, nullable: true })
  lastUpdateTime: string;

  @Column({ name: 'remark', type: 'text', nullable: true })
  remark: string;
}
