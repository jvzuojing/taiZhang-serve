import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditService } from '@/modules/audit/audit.service';
import { IssueService } from '@/modules/issue/issue.service';
import { MetricService } from '@/modules/metric/metric.service';
import { LEDGER_METAS } from '@/common/config/ledger-meta';

/** 台账物理表白名单 */
const TABLES: Record<string, { name: string; table: string; label: string; owner?: string }> = {
  access: { name: '数据接入台账', table: 'ledger_access', label: 'source_table', owner: 'owner' },
  std: { name: '标准层台账', table: 'ledger_std', label: 'stg_en', owner: 'owner' },
  detail: { name: '明细层台账', table: 'ledger_detail', label: 'ods_en' },
  dws: { name: '汇总层台账(DWS)', table: 'ledger_dws', label: 'en_name' },
  ads: { name: '主题层台账', table: 'ledger_ads', label: 'ads_en' },
};

@Injectable()
export class DashboardService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
    private readonly issueService: IssueService,
    private readonly metricService: MetricService,
  ) {}

  async summary() {
    const modules: { module: string; name: string; count: number }[] = [];
    for (const [module, conf] of Object.entries(TABLES)) {
      const [row] = await this.dataSource.query(`SELECT COUNT(1)::int AS total FROM ${conf.table}`);
      modules.push({ module, name: conf.name, count: Number(row?.total || 0) });
    }

    const [fieldRow] = await this.dataSource.query(
      `SELECT
        (SELECT COALESCE(SUM(field_count),0)::int FROM ledger_access) AS access_fields,
        (SELECT COALESCE(SUM(field_count),0)::int FROM ledger_dws) AS dws_fields,
        (SELECT COALESCE(SUM(data_volume),0)::numeric FROM ledger_access) AS access_volume,
        (SELECT COALESCE(SUM(stg_volume),0)::numeric FROM ledger_std) AS stg_volume,
        (SELECT COALESCE(SUM(ods_volume),0)::numeric FROM ledger_std) AS ods_volume,
        (SELECT COALESCE(SUM(ads_volume),0)::numeric FROM ledger_ads) AS ads_volume`,
    );

    const ownerRows = await this.dataSource.query(
      `SELECT owner, COUNT(1)::int AS total FROM (
         SELECT owner FROM ledger_access WHERE owner IS NOT NULL AND owner <> ''
         UNION ALL
         SELECT owner FROM ledger_std WHERE owner IS NOT NULL AND owner <> ''
       ) t GROUP BY owner ORDER BY total DESC LIMIT 20`,
    );

    const deptRows = await this.dataSource.query(
      `SELECT source_dept AS dept, COUNT(1)::int AS total FROM ledger_access
       WHERE source_dept IS NOT NULL AND source_dept <> ''
       GROUP BY source_dept ORDER BY total DESC LIMIT 20`,
    );

    const cycleRows = await this.dataSource.query(
      `SELECT update_cycle AS cycle, COUNT(1)::int AS total FROM ledger_access
       WHERE update_cycle IS NOT NULL AND update_cycle <> ''
       GROUP BY update_cycle ORDER BY total DESC`,
    );

    const platformRows = await this.dataSource.query(
      `SELECT source_platform AS platform, COUNT(1)::int AS total FROM ledger_access
       WHERE source_platform IS NOT NULL AND source_platform <> ''
       GROUP BY source_platform ORDER BY total DESC LIMIT 15`,
    );

    const issueStats = await this.issueService.stats();
    const recentAudits = await this.auditService.recent(12);
    const latestMetricDates: Record<string, string | null> = {};
    for (const m of LEDGER_METAS) {
      if (m.metrics?.length) latestMetricDates[m.module] = await this.metricService.latestDate(m.module);
    }

    const totalFields = Number(fieldRow?.access_fields || 0) + Number(fieldRow?.dws_fields || 0);

    return {
      modules,
      totalTables: modules.reduce((a, b) => a + b.count, 0),
      totalFields,
      volumes: {
        accessVolume: Number(fieldRow?.access_volume || 0),
        stgVolume: Number(fieldRow?.stg_volume || 0),
        odsVolume: Number(fieldRow?.ods_volume || 0),
        adsVolume: Number(fieldRow?.ads_volume || 0),
      },
      ownerDistribution: ownerRows.map((r) => ({ name: r.owner, total: Number(r.total) })),
      deptDistribution: deptRows.map((r) => ({ name: r.dept, total: Number(r.total) })),
      cycleDistribution: cycleRows.map((r) => ({ name: r.cycle, total: Number(r.total) })),
      platformDistribution: platformRows.map((r) => ({ name: r.platform, total: Number(r.total) })),
      issueStats,
      issueTotal: issueStats.reduce((a, b) => a + b.total, 0),
      issuePending: issueStats
        .filter((s) => s.status === '待处理' || s.status === '处理中')
        .reduce((a, b) => a + b.total, 0),
      recentAudits,
      latestMetricDates,
    };
  }
}
