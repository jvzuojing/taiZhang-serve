import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessLedger } from './entities/access-ledger.entity';
import { AccessLedgerField } from './entities/access-ledger-field.entity';
import { AccessService } from './access.service';
import { AccessController } from './access.controller';
import { AuditModule } from '@/modules/audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([AccessLedger, AccessLedgerField]), AuditModule],
  providers: [AccessService],
  controllers: [AccessController],
  exports: [AccessService],
})
export class AccessModule {}
