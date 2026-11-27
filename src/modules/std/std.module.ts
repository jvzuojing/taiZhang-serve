import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StdLedger } from './entities/std-ledger.entity';
import { StdService } from './std.service';
import { StdController } from './std.controller';
import { AuditModule } from '@/modules/audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([StdLedger]), AuditModule],
  providers: [StdService],
  controllers: [StdController],
  exports: [StdService],
})
export class StdModule {}
