import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { MetricService } from './metric.service';
import { CurrentUser, CurrentUserPayload } from '@/common/decorators/auth.decorators';

@Controller('metric')
export class MetricController {
  constructor(private readonly service: MetricService) {}

  /** 批量填报页：待填报列表 + 指标定义 */
  @Get('targets')
  targets(@Query('module') module: string, @Query() query: any) {
    return this.service.targets(module, query);
  }

  @Post('batch-fill')
  batchFill(@Body() dto: any, @CurrentUser() user: CurrentUserPayload) {
    return this.service.batchFill(dto, user);
  }

  @Post('snapshot')
  addOne(@Body() dto: any, @CurrentUser() user: CurrentUserPayload) {
    return this.service.addOne(dto, user);
  }

  @Delete('snapshot/:id')
  remove(@Param('id') id: string) {
    return this.service.removeSnapshot(Number(id));
  }

  @Get('trend/:module/:entityId')
  trend(@Param('module') module: string, @Param('entityId') entityId: string) {
    return this.service.trend(module, Number(entityId));
  }

  @Get('list/:module/:entityId')
  list(@Param('module') module: string, @Param('entityId') entityId: string) {
    return this.service.list(module, Number(entityId));
  }

  @Get('latest-date/:module')
  latestDate(@Param('module') module: string) {
    return this.service.latestDate(module);
  }
}
