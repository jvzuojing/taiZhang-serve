import { Module } from '@nestjs/common';
import { ExcelService } from './excel.service';
import { ExcelController } from './excel.controller';
import { AccessModule } from '@/modules/access/access.module';
import { StdModule } from '@/modules/std/std.module';
import { DetailModule } from '@/modules/detail/detail.module';
import { DwsModule } from '@/modules/dws/dws.module';
import { AdsModule } from '@/modules/ads/ads.module';
import { IssueModule } from '@/modules/issue/issue.module';
import { AuditModule } from '@/modules/audit/audit.module';

@Module({
  imports: [AccessModule, StdModule, DetailModule, DwsModule, AdsModule, IssueModule, AuditModule],
  providers: [ExcelService],
  controllers: [ExcelController],
})
export class ExcelModule {}
