import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const res = context.switchToHttp().getResponse();
    // 文件下载等场景直接透传
    if (res.getHeader && res.getHeader('x-raw-response')) {
      return next.handle();
    }
    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && 'code' in data && 'data' in data) {
          return data;
        }
        return { code: 0, message: 'ok', data: data === undefined ? null : data };
      }),
    );
  }
}
