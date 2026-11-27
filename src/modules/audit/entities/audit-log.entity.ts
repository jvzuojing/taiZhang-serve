import { Column, Entity, Index } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
}

@Entity('audit_log')
@Index(['module', 'entityId'])
@Index(['createdAt'])
export class AuditLog extends BaseRecord {
  /** 模块标识，如 access */
  @Column({ name: 'module', length: 32 })
  module: string;

  /** 模块中文名，如 数据接入台账 */
  @Column({ name: 'module_name', length: 64 })
  moduleName: string;

  @Column({ name: 'action', type: 'varchar', length: 16 })
  action: AuditAction;

  @Column({ name: 'entity_id', type: 'int', nullable: true })
  entityId: number;

  /** 实体显示名，如 表名 */
  @Column({ name: 'entity_label', length: 255, nullable: true })
  entityLabel: string;

  /** 变更字段属性名 */
  @Column({ name: 'field', length: 64, nullable: true })
  field: string;

  /** 变更字段中文名 */
  @Column({ name: 'field_label', length: 128, nullable: true })
  fieldLabel: string;

  @Column({ name: 'old_value', type: 'text', nullable: true })
  oldValue: string;

  @Column({ name: 'new_value', type: 'text', nullable: true })
  newValue: string;

  @Column({ name: 'operator_id', type: 'int', nullable: true })
  operatorId: number;

  @Column({ name: 'operator_name', length: 64, nullable: true })
  operatorName: string;
}
