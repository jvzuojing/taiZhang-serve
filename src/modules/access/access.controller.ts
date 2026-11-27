import { Controller, Get, Query } from '@nestjs/common';
import { AccessService } from './access.service';
import { BaseLedgerController } from '@/common/base/base-ledger.controller';
import { AccessLedger } from './entities/access-ledger.entity';

@Controller('access')
export class AccessController extends BaseLedgerController<AccessLedger> {
  constructor(private readonly accessService: AccessService) {
    super(accessService);
  }

  /** 按字段名反查含有该字段的接入表 */
  @Get('field-search')
  fieldSearch(@Query('fieldName') fieldName: string) {
    return this.accessService.searchTablesByFieldName(fieldName);
  }
}
