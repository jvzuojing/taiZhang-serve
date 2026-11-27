import { Column, Entity } from 'typeorm';
import { BaseRecord } from '@/common/base/base-record.entity';

export enum UserRole {
  /** 管理员：全部权限 */
  ADMIN = 'ADMIN',
  /** 数据责任人：可维护自己负责的台账数据 */
  OWNER = 'OWNER',
  /** 只读：仅可查看 */
  VIEWER = 'VIEWER',
}

@Entity('sys_user')
export class User extends BaseRecord {
  @Column({ name: 'username', length: 64, unique: true })
  username: string;

  @Column({ name: 'password', length: 128, select: false })
  password: string;

  @Column({ name: 'real_name', length: 64 })
  realName: string;

  @Column({ name: 'role', type: 'varchar', length: 16, default: UserRole.VIEWER })
  role: UserRole;

  @Column({ name: 'dept', length: 128, nullable: true })
  dept: string;

  @Column({ name: 'phone', length: 32, nullable: true })
  phone: string;

  @Column({ name: 'status', type: 'int', default: 1 })
  status: number;

  @Column({ name: 'last_login_at', type: 'timestamp', nullable: true })
  lastLoginAt: Date;
}
