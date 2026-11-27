import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { LEDGER_METAS, LEDGER_META_MAP } from '@/common/config/ledger-meta';

@Controller('meta')
export class MetaController {
  /** 全部台账模块的列配置（前端据此渲染表格/表单） */
  @Get('ledgers')
  ledgers() {
    return LEDGER_METAS;
  }

  @Get('ledgers/:module')
  one(@Param('module') module: string) {
    const meta = LEDGER_META_MAP[module];
    if (!meta) throw new NotFoundException('模块不存在');
    return meta;
  }

  /** 问题清单的字段与选项 */
  @Get('issue-options')
  issueOptions() {
    return {
      modules: LEDGER_METAS.map((m) => ({ value: m.module, label: m.name })),
      severities: ['高', '中', '低'],
      statuses: ['待处理', '处理中', '已解决', '已关闭'],
      sources: ['数据核对', '接口联调', '用户反馈', '日常巡检', '领导交办', '其他'],
    };
  }
}
