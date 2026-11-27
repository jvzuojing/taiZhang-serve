import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { BaseLedgerService } from './base-ledger.service';
import { BaseRecord } from './base-record.entity';
import { CurrentUser, CurrentUserPayload } from '@/common/decorators/auth.decorators';

@Controller()
export abstract class BaseLedgerController<T extends BaseRecord> {
  protected constructor(protected readonly service: BaseLedgerService<T>) {}

  @Get('page')
  page(@Query() query: any) {
    return this.service.page(query);
  }

  @Get('all')
  all(@Query() query: any) {
    return this.service.allForExport(query);
  }

  @Get('detail/:id')
  detail(@Param('id') id: string) {
    return this.service.findOne(Number(id));
  }

  @Post()
  create(@Body() dto: any, @CurrentUser() user: CurrentUserPayload) {
    return this.service.create(dto, user);
  }

  @Put('detail/:id')
  update(@Param('id') id: string, @Body() dto: any, @CurrentUser() user: CurrentUserPayload) {
    return this.service.update(Number(id), dto, user);
  }

  @Delete('detail/:id')
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.service.remove(Number(id), user);
  }

  @Post('batch-delete')
  batchDelete(@Body('ids') ids: number[], @CurrentUser() user: CurrentUserPayload) {
    return this.service.removeMany(ids || [], user);
  }
}
