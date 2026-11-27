import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { IssueService } from './issue.service';
import { CurrentUser, CurrentUserPayload } from '@/common/decorators/auth.decorators';

@Controller('issue')
export class IssueController {
  constructor(private readonly service: IssueService) {}

  @Get('page')
  page(@Query() query: any) {
    return this.service.page(query);
  }

  @Get('stats')
  stats() {
    return this.service.stats();
  }

  @Get('detail/:id')
  detail(@Param('id') id: string) {
    return this.service.findOne(Number(id));
  }

  @Post()
  create(@Body() dto: any, @CurrentUser() user: CurrentUserPayload) {
    return this.service.create(dto, user);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: any, @CurrentUser() user: CurrentUserPayload) {
    return this.service.update(Number(id), dto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.service.remove(Number(id), user);
  }

  @Post('batch-delete')
  batchDelete(@Body('ids') ids: number[], @CurrentUser() user: CurrentUserPayload) {
    return this.service.removeMany(ids, user);
  }
}
