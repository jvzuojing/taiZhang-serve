import { Controller, Get, Param, Query } from '@nestjs/common';
import { AuditService } from './audit.service';

@Controller('audit')
export class AuditController {
  constructor(private readonly service: AuditService) {}

  @Get('page')
  page(@Query() query: any) {
    return this.service.page(query);
  }

  @Get('recent')
  recent(@Query('limit') limit: string) {
    return this.service.recent(Number(limit) || 10);
  }

  @Get('history/:module/:entityId')
  history(@Param('module') module: string, @Param('entityId') entityId: string) {
    return this.service.history(module, Number(entityId));
  }
}
