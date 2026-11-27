import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ExcelService } from './excel.service';
import { CurrentUser, CurrentUserPayload, Roles } from '@/common/decorators/auth.decorators';
import { UserRole } from '@/modules/user/entities/user.entity';

function sendFile(res: Response, buffer: Buffer, filename: string) {
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
  );
  res.end(buffer);
}

@Controller('excel')
export class ExcelController {
  constructor(private readonly service: ExcelService) {}

  @Get('export/:module')
  async export(@Param('module') module: string, @Query() query: any, @Res() res: Response) {
    const { buffer, filename } = await this.service.export(module, query);
    sendFile(res, buffer, filename);
  }

  @Get('template/:module')
  async template(@Param('module') module: string, @Res() res: Response) {
    const { buffer, filename } = await this.service.template(module);
    sendFile(res, buffer, filename);
  }

  @Get('export-issues')
  async exportIssues(@Query() query: any, @Res() res: Response) {
    const { buffer, filename } = await this.service.exportIssues(query);
    sendFile(res, buffer, filename);
  }

  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @Post('import/:module')
  @UseInterceptors(FileInterceptor('file'))
  async import(
    @Param('module') module: string,
    @UploadedFile() file: any,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    if (!file?.buffer) throw new Error('请选择要导入的 Excel 文件');
    return this.service.import(module, file.buffer, user);
  }
}
