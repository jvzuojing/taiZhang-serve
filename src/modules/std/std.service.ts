import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StdLedger } from './entities/std-ledger.entity';
import { BaseLedgerService } from '@/common/base/base-ledger.service';
import { AuditService } from '@/modules/audit/audit.service';
import { STD_META } from '@/common/config/ledger-meta';

@Injectable()
export class StdService extends BaseLedgerService<StdLedger> {
  constructor(
    @InjectRepository(StdLedger) repo: Repository<StdLedger>,
    audit: AuditService,
  ) {
    super(repo, audit, STD_META);
  }
}
