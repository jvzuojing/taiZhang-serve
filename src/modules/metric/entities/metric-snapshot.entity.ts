import { Column, Entity, Index } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';

/** 指标快照：记录某张表某个指标在某个日期上的取值，用于趋势分析 */
@Entity('metric_snapshot')
@Index(['module', 'entityId', 'metricCode', 'snapshotDate'], { unique: true })
export class MetricSnapshot extends BaseRecord {
  @Column({ name: 'module', length: 32 })
  module: string;

  @Column({ name: 'entity_id', type: 'int' })
  entityId: number;

  @Column({ name: 'entity_label', length: 255, nullable: true })
  entityLabel: string;

  @Column({ name: 'metric_code', length: 64 })
  metricCode: string;

  @Column({ name: 'metric_name', length: 64 })
  metricName: string;

  @Column({ name: 'snapshot_date', type: 'date' })
  snapshotDate: string;

  @Column({ name: 'value', type: 'numeric', precision: 20, scale: 2, nullable: true })
  value: string;

  @Column({ name: 'remark', length: 500, nullable: true })
  remark: string;

  @Column({ name: 'created_by', length: 64, nullable: true })
  createdBy: string;
}
