import { Controller } from '@nestjs/common';
import { AdsService } from './ads.service';
import { BaseLedgerController } from '@/common/base/base-ledger.controller';
import { AdsLedger } from './entities/ads-ledger.entity';

@Controller('ads')
export class AdsController extends BaseLedgerController<AdsLedger> {
  constructor(service: AdsService) {
    super(service);
  }
}
