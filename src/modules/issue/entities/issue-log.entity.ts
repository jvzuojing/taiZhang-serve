import { Column, Entity } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';

export enum IssueStatus {
  PENDING = '待处理',
  PROCESSING = '处理中',
  RESOLVED = '已解决',
  CLOSED = '已关闭',
}

/** 问题清单 */
@Entity('issue_log')
export class IssueLog extends BaseRecord {
  @Column({ name: 'title', length: 255 })
  title: string;

  /** 所属模块，可为空表示通用问题 */
  @Column({ name: 'module', length: 32, nullable: true })
  module: string;

  /** 关联的台账记录ID */
  @Column({ name: 'entity_id', type: 'int', nullable: true })
  entityId: number;

  /** 关联表名/对象名 */
  @Column({ name: 'table_name', length: 255, nullable: true })
  tableName: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string;

  /** 发现来源 */
  @Column({ name: 'source', length: 128, nullable: true })
  source: string;

  @Column({ name: 'found_at', length: 64, nullable: true })
  foundAt: string;

  @Column({ name: 'reporter', length: 64, nullable: true })
  reporter: string;

  @Column({ name: 'owner', length: 64, nullable: true })
  owner: string;

  @Column({ name: 'severity', length: 16, default: '中' })
  severity: string;

  @Column({ name: 'status', type: 'varchar', length: 16, default: IssueStatus.PENDING })
  status: IssueStatus;

  @Column({ name: 'solution', type: 'text', nullable: true })
  solution: string;

  @Column({ name: 'resolved_at', length: 64, nullable: true })
  resolvedAt: string;
}
