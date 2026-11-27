/**
 * 初始化演示账号（管理员由服务启动时自动创建）
 * 用法：npm run seed
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '@/app.module';
import { UserService } from '@/modules/user/user.service';
import { UserRole } from '@/modules/user/entities/user.entity';

const logger = new Logger('Seed');

const DEMO_USERS = [
  { username: 'owner01', realName: '张数据', role: UserRole.OWNER, dept: '数据管理科', password: '123456' },
  { username: 'owner02', realName: '李治理', role: UserRole.OWNER, dept: '数据接入科', password: '123456' },
  { username: 'viewer01', realName: '王查看', role: UserRole.VIEWER, dept: '业务科室', password: '123456' },
];

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const userService = app.get(UserService);

  for (const u of DEMO_USERS) {
    try {
      await userService.create(u);
      logger.log(`已创建账号：${u.username} / ${u.password}（${u.role}）`);
    } catch (e: any) {
      logger.warn(`跳过 ${u.username}：${e?.message}`);
    }
  }

  await app.close();
  process.exit(0);
}

main().catch((e) => {
  logger.error(e?.stack || e?.message || String(e));
  process.exit(1);
});
