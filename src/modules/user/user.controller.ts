import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { UserService } from './user.service';
import { CurrentUser, CurrentUserPayload, Roles } from '@/common/decorators/auth.decorators';
import { UserRole } from './entities/user.entity';

@Controller('user')
export class UserController {
  constructor(private readonly service: UserService) {}

  /** 责任人下拉选项：所有登录用户可用 */
  @Get('options')
  options() {
    return this.service.options();
  }

  @Roles(UserRole.ADMIN)
  @Get('page')
  page(@Query() query: any) {
    return this.service.page(query);
  }

  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() dto: any) {
    return this.service.create(dto);
  }

  @Roles(UserRole.ADMIN)
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.service.update(Number(id), dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.service.remove(Number(id), user.id);
  }

  @Roles(UserRole.ADMIN)
  @Post(':id/reset-password')
  resetPassword(@Param('id') id: string, @Body('password') password: string) {
    return this.service.resetPassword(Number(id), password);
  }
}
