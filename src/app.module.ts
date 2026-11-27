import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';

import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';

import { AuthModule } from '@/modules/auth/auth.module';
import { UserModule } from '@/modules/user/user.module';
import { AuditModule } from '@/modules/audit/audit.module';
import { AccessModule } from '@/modules/access/access.module';
import { StdModule } from '@/modules/std/std.module';
import { DetailModule } from '@/modules/detail/detail.module';
import { DwsModule } from '@/modules/dws/dws.module';
import { AdsModule } from '@/modules/ads/ads.module';
import { MetricModule } from '@/modules/metric/metric.module';
import { IssueModule } from '@/modules/issue/issue.module';
import { DashboardModule } from '@/modules/dashboard/dashboard.module';
import { ExcelModule } from '@/modules/excel/excel.module';
import { MetaModule } from '@/modules/meta/meta.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env'] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5432)),
        username: config.get('DB_USER', 'postgres'),
        password: config.get('DB_PASSWORD', 'postgres'),
        database: config.get('DB_NAME', 'ledger'),
        autoLoadEntities: true,
        synchronize: config.get('DB_SYNC', 'true') === 'true',
        logging: config.get('DB_LOGGING', 'false') === 'true',
      }),
    }),
    AuthModule,
    UserModule,
    AuditModule,
    AccessModule,
    StdModule,
    DetailModule,
    DwsModule,
    AdsModule,
    MetricModule,
    IssueModule,
    DashboardModule,
    ExcelModule,
    MetaModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
