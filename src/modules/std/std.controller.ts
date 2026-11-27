import { Controller } from '@nestjs/common';
import { StdService } from './std.service';
import { BaseLedgerController } from '@/common/base/base-ledger.controller';
import { StdLedger } from './entities/std-ledger.entity';

@Controller('std')
export class StdController extends BaseLedgerController<StdLedger> {
  constructor(service: StdService) {
    super(service);
  }
}
