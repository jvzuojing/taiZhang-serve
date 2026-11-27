import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdsLedger } from './entities/ads-ledger.entity';
import { BaseLedgerService } from '@/common/base/base-ledger.service';
import { AuditService } from '@/modules/audit/audit.service';
import { ADS_META } from '@/common/config/ledger-meta';

@Injectable()
export class AdsService extends BaseLedgerService<AdsLedger> {
  constructor(
    @InjectRepository(AdsLedger) repo: Repository<AdsLedger>,
    audit: AuditService,
  ) {
    super(repo, audit, ADS_META);
  }
}
