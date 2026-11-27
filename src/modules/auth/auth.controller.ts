import { Body, Controller, Get, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CurrentUser, CurrentUserPayload, Public } from '@/common/decorators/auth.decorators';

@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() body: { username: string; password: string }) {
    return this.service.login(body?.username, body?.password);
  }

  @Get('profile')
  profile(@CurrentUser() user: CurrentUserPayload) {
    return this.service.profile(user.id);
  }

  @Post('change-password')
  changePassword(
    @CurrentUser() user: CurrentUserPayload,
    @Body() body: { oldPassword: string; newPassword: string },
  ) {
    return this.service.changePassword(user.id, body?.oldPassword, body?.newPassword);
  }
}
