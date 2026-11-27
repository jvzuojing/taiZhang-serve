import { Controller } from '@nestjs/common';
import { DetailService } from './detail.service';
import { BaseLedgerController } from '@/common/base/base-ledger.controller';
import { DetailLedger } from './entities/detail-ledger.entity';

@Controller('detail-ledger')
export class DetailController extends BaseLedgerController<DetailLedger> {
  constructor(service: DetailService) {
    super(service);
  }
}
