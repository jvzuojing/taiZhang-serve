import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from './entities/user.entity';
import { normalizePage, PageQuery, PageResult } from '@/common/dto/query.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  /** 首次启动创建默认管理员 */
  async ensureAdmin(username: string, password: string, realName: string) {
    const exists = await this.repo.findOne({ where: { username } });
    if (exists) return;
    const user = this.repo.create({
      username,
      password: await bcrypt.hash(password, 10),
      realName,
      role: UserRole.ADMIN,
      status: 1,
    });
    await this.repo.save(user);
  }

  async page(query: PageQuery): Promise<PageResult<User>> {
    const { page, pageSize, skip, take } = normalizePage(query);
    const qb = this.repo.createQueryBuilder('t').orderBy('t.id', 'ASC');
    if (query.keyword) {
      qb.andWhere('(t.username ILIKE :kw OR t.realName ILIKE :kw OR t.dept ILIKE :kw)', {
        kw: `%${query.keyword}%`,
      });
    }
    if (query.role) qb.andWhere('t.role = :role', { role: query.role });
    const [list, total] = await qb.skip(skip).take(take).getManyAndCount();
    return { list, total, page, pageSize };
  }

  /** 下拉选项：责任人列表 */
  async options(): Promise<{ id: number; realName: string; username: string; role: string }[]> {
    const list = await this.repo.find({ where: { status: 1 }, order: { id: 'ASC' } });
    return list.map((u) => ({ id: u.id, realName: u.realName, username: u.username, role: u.role }));
  }

  async create(dto: any): Promise<User> {
    if (!dto?.username) throw new BadRequestException('用户名必填');
    const exists = await this.repo.findOne({ where: { username: dto.username } });
    if (exists) throw new BadRequestException('用户名已存在');
    const user = this.repo.create({
      username: dto.username,
      realName: dto.realName || dto.username,
      role: dto.role || UserRole.VIEWER,
      dept: dto.dept || null,
      phone: dto.phone || null,
      status: dto.status === undefined ? 1 : Number(dto.status),
      password: await bcrypt.hash(dto.password || '123456', 10),
    });
    return this.repo.save(user);
  }

  async update(id: number, dto: any): Promise<User> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('用户不存在');
    const patch: Partial<User> = {};
    if (dto.realName !== undefined) patch.realName = dto.realName;
    if (dto.role !== undefined) patch.role = dto.role;
    if (dto.dept !== undefined) patch.dept = dto.dept;
    if (dto.phone !== undefined) patch.phone = dto.phone;
    if (dto.status !== undefined) patch.status = Number(dto.status);
    if (dto.password) patch.password = await bcrypt.hash(dto.password, 10);
    await this.repo.update(id, patch);
    return this.repo.findOne({ where: { id } });
  }

  async remove(id: number, operatorId: number): Promise<boolean> {
    if (id === operatorId) throw new BadRequestException('不能删除当前登录账号');
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('用户不存在');
    await this.repo.remove(user);
    return true;
  }

  async resetPassword(id: number, password: string): Promise<boolean> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('用户不存在');
    await this.repo.update(id, { password: await bcrypt.hash(password || '123456', 10) });
    return true;
  }
}
