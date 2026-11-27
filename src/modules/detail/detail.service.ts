import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DetailLedger } from './entities/detail-ledger.entity';
import { BaseLedgerService } from '@/common/base/base-ledger.service';
import { AuditService } from '@/modules/audit/audit.service';
import { DETAIL_META } from '@/common/config/ledger-meta';

@Injectable()
export class DetailService extends BaseLedgerService<DetailLedger> {
  constructor(
    @InjectRepository(DetailLedger) repo: Repository<DetailLedger>,
    audit: AuditService,
  ) {
    super(repo, audit, DETAIL_META);
  }
}
