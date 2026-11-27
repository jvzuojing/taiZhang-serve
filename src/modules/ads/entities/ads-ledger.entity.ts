import { Column, Entity } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';

/** 主题层台账（DWS → ADS） */
@Entity('ledger_ads')
export class AdsLedger extends BaseRecord {
  @Column({ name: 'dws_cn', length: 255, nullable: true })
  dwsCn: string;

  @Column({ name: 'dws_en', length: 255, nullable: true })
  dwsEn: string;

  @Column({ name: 'dws_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  dwsVolume: string;

  @Column({ name: 'extract_date', length: 64, nullable: true })
  extractDate: string;

  @Column({ name: 'ads_cn', length: 255, nullable: true })
  adsCn: string;

  @Column({ name: 'ads_en', length: 255, nullable: true })
  adsEn: string;

  @Column({ name: 'ads_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  adsVolume: string;

  @Column({ name: 'last_update_time', length: 64, nullable: true })
  lastUpdateTime: string;

  @Column({ name: 'remark', type: 'text', nullable: true })
  remark: string;
}
