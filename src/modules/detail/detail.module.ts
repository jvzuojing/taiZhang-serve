import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DetailLedger } from './entities/detail-ledger.entity';
import { DetailService } from './detail.service';
import { DetailController } from './detail.controller';
import { AuditModule } from '@/modules/audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([DetailLedger]), AuditModule],
  providers: [DetailService],
  controllers: [DetailController],
  exports: [DetailService],
})
export class DetailModule {}
