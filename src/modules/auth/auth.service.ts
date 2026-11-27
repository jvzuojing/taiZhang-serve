import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from '@/modules/user/entities/user.entity';
import { CurrentUserPayload } from '@/common/decorators/auth.decorators';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  async login(username: string, password: string) {
    const user = await this.userRepo
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.username = :username', { username })
      .getOne();

    if (!user) throw new UnauthorizedException('用户名或密码错误');
    if (user.status !== 1) throw new UnauthorizedException('账号已被停用，请联系管理员');

    const matched = await bcrypt.compare(password || '', user.password || '');
    if (!matched) throw new UnauthorizedException('用户名或密码错误');

    const payload: CurrentUserPayload = {
      id: user.id,
      username: user.username,
      realName: user.realName,
      role: user.role,
    };
    const token = await this.jwt.signAsync(payload);
    await this.userRepo.update(user.id, { lastLoginAt: new Date() });

    return { token, user: payload };
  }

  async profile(id: number) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new UnauthorizedException('用户不存在');
    return {
      id: user.id,
      username: user.username,
      realName: user.realName,
      role: user.role,
      dept: user.dept,
      phone: user.phone,
    };
  }

  async changePassword(id: number, oldPassword: string, newPassword: string) {
    const user = await this.userRepo
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.id = :id', { id })
      .getOne();
    if (!user) throw new UnauthorizedException('用户不存在');
    const matched = await bcrypt.compare(oldPassword || '', user.password || '');
    if (!matched) throw new UnauthorizedException('原密码不正确');
    const hash = await bcrypt.hash(newPassword, 10);
    await this.userRepo.update(id, { password: hash });
    return true;
  }

  static isAdmin(role?: string) {
    return role === UserRole.ADMIN;
  }
}
