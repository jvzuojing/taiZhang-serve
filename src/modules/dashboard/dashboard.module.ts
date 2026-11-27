import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { AuditModule } from '@/modules/audit/audit.module';
import { IssueModule } from '@/modules/issue/issue.module';
import { MetricModule } from '@/modules/metric/metric.module';

@Module({
  imports: [AuditModule, IssueModule, MetricModule],
  providers: [DashboardService],
  controllers: [DashboardController],
})
export class DashboardModule {}
