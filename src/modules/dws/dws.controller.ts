import { Controller, Get, Query } from '@nestjs/common';
import { DwsService } from './dws.service';
import { BaseLedgerController } from '@/common/base/base-ledger.controller';
import { DwsLedger } from './entities/dws-ledger.entity';

@Controller('dws')
export class DwsController extends BaseLedgerController<DwsLedger> {
  constructor(private readonly dwsService: DwsService) {
    super(dwsService);
  }

  @Get('field-search')
  fieldSearch(@Query('fieldName') fieldName: string) {
    return this.dwsService.searchByFieldName(fieldName);
  }
}
