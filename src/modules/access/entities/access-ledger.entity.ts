import { Column, Entity, OneToMany } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';
import { AccessLedgerField } from './access-ledger-field.entity';

/** 数据接入台账（源系统接入，表级） */
@Entity('ledger_access')
export class AccessLedger extends BaseRecord {
  @Column({ name: 'topic_db', length: 100, nullable: true })
  topicDb: string;

  @Column({ name: 'source_platform', length: 128, nullable: true })
  sourcePlatform: string;

  @Column({ name: 'migrate_status', length: 128, nullable: true })
  migrateStatus: string;

  @Column({ name: 'source_dept', length: 255, nullable: true })
  sourceDept: string;

  @Column({ name: 'source_table', length: 255, nullable: true })
  sourceTable: string;

  @Column({ name: 'table_comment', length: 500, nullable: true })
  tableComment: string;

  @Column({ name: 'provide_type', length: 64, nullable: true })
  provideType: string;

  /** 表字段原始文本（逗号分隔），同时拆分为明细行 */
  @Column({ name: 'fields_text', type: 'text', nullable: true })
  fieldsText: string;

  @Column({ name: 'field_count', type: 'int', default: 0 })
  fieldCount: number;

  @Column({ name: 'data_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  dataVolume: string;

  @Column({ name: 'stg_field_count', type: 'int', nullable: true })
  stgFieldCount: number;

  @Column({ name: 'storage_size', length: 64, nullable: true })
  storageSize: string;

  @Column({ name: 'peer_volume', length: 64, nullable: true })
  peerVolume: string;

  @Column({ name: 'update_cycle', length: 32, nullable: true })
  updateCycle: string;

  @Column({ name: 'update_mode', length: 32, nullable: true })
  updateMode: string;

  @Column({ name: 'push_status', length: 128, nullable: true })
  pushStatus: string;

  @Column({ name: 'updated_this_cycle', length: 64, nullable: true })
  updatedThisCycle: string;

  @Column({ name: 'data_update_time', length: 64, nullable: true })
  dataUpdateTime: string;

  @Column({ name: 'update_fields', length: 500, nullable: true })
  updateFields: string;

  @Column({ name: 'schedule_config', length: 255, nullable: true })
  scheduleConfig: string;

  @Column({ name: 'dict_integrity', length: 128, nullable: true })
  dictIntegrity: string;

  @Column({ name: 'dict_supplemented', length: 128, nullable: true })
  dictSupplemented: string;

  @Column({ name: 'access_mode', length: 64, nullable: true })
  accessMode: string;

  @Column({ name: 'first_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  firstVolume: string;

  @Column({ name: 'second_volume', type: 'numeric', precision: 20, scale: 0, nullable: true })
  secondVolume: string;

  @Column({ name: 'is_dict_table', length: 32, nullable: true })
  isDictTable: string;

  @Column({ name: 'collect_requirement', length: 128, nullable: true })
  collectRequirement: string;

  @Column({ name: 'daily_increment', length: 64, nullable: true })
  dailyIncrement: string;

  @Column({ name: 'increment_flag_desc', length: 500, nullable: true })
  incrementFlagDesc: string;

  @Column({ name: 'primary_key', length: 255, nullable: true })
  primaryKey: string;

  @Column({ name: 'foreign_key', length: 500, nullable: true })
  foreignKey: string;

  @Column({ name: 'single_deadline', length: 64, nullable: true })
  singleDeadline: string;

  @Column({ name: 'owner', length: 64, nullable: true })
  owner: string;

  @Column({ name: 'remark', type: 'text', nullable: true })
  remark: string;

  @OneToMany(() => AccessLedgerField, (f) => f.ledger, { cascade: true })
  fields: AccessLedgerField[];
}
