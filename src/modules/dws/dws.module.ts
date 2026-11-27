import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DwsLedger } from './entities/dws-ledger.entity';
import { DwsLedgerField } from './entities/dws-ledger-field.entity';
import { DwsService } from './dws.service';
import { DwsController } from './dws.controller';
import { AuditModule } from '@/modules/audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([DwsLedger, DwsLedgerField]), AuditModule],
  providers: [DwsService],
  controllers: [DwsController],
  exports: [DwsService],
})
export class DwsModule {}
