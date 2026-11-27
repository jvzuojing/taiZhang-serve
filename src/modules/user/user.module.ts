import { Module, OnApplicationBootstrap } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UserService],
  controllers: [UserController],
  exports: [UserService],
})
export class UserModule implements OnApplicationBootstrap {
  constructor(
    private readonly service: UserService,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    await this.service.ensureAdmin(
      this.config.get('ADMIN_USERNAME', 'admin'),
      this.config.get('ADMIN_PASSWORD', 'admin123'),
      this.config.get('ADMIN_REALNAME', '系统管理员'),
    );
  }
}
