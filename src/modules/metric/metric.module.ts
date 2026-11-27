import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetricSnapshot } from './entities/metric-snapshot.entity';
import { MetricService } from './metric.service';
import { MetricController } from './metric.controller';

@Module({
  imports: [TypeOrmModule.forFeature([MetricSnapshot])],
  providers: [MetricService],
  controllers: [MetricController],
  exports: [MetricService],
})
export class MetricModule {}
