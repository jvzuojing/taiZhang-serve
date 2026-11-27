/**
 * 台账元数据配置：一份配置同时驱动
 * 1) 后端字段级变更留痕的中文标签
 * 2) 前端列表列 / 详情字段 / 筛选条件
 * 3) Excel 导入导出的表头映射
 */

export type ColumnType = 'text' | 'longtext' | 'number' | 'date' | 'select';

export interface LedgerColumn {
  /** 实体属性名 */
  key: string;
  /** 中文标签 */
  label: string;
  /** 控件类型 */
  type: ColumnType;
  /** 列表宽度 */
  width?: number;
  /** 是否在列表中默认展示 */
  inList?: boolean;
  /** 是否作为筛选条件 */
  filterable?: boolean;
  /** 是否可关键字模糊搜索 */
  searchable?: boolean;
  /** select 选项 */
  options?: string[];
  /** 列表是否省略显示 */
  ellipsis?: boolean;
}

export interface LedgerMeta {
  /** 模块标识 */
  module: string;
  /** 模块中文名 */
  name: string;
  /** 排序 */
  order: number;
  /** 作为实体显示名称的字段 */
  labelKey: string;
  /** 是否含子表（字段明细） */
  hasChildren?: boolean;
  /** 子表标签 */
  childrenLabel?: string;
  /** 指标定义（用于指标快照） */
  metrics?: { code: string; name: string; unit?: string }[];
  columns: LedgerColumn[];
}

const UPDATE_CYCLE_OPTIONS = ['每日', '每周', '每月', '每季度', '每年', '不更新'];
const SYNC_MODE_OPTIONS = ['全量同步', '增量同步', '文件', '接口'];

/** 1. 数据接入台账 */
export const ACCESS_META: LedgerMeta = {
  module: 'access',
  name: '数据接入台账',
  order: 1,
  labelKey: 'sourceTable',
  hasChildren: true,
  childrenLabel: '字段明细',
  metrics: [
    { code: 'preVolume', name: '前置库数据量', unit: '条' },
    { code: 'stgVolume', name: 'STG数据量', unit: '条' },
  ],
  columns: [
    { key: 'topicDb', label: '专题库', type: 'text', width: 90, inList: true, filterable: true },
    { key: 'sourcePlatform', label: '来源平台', type: 'text', width: 130, inList: true, filterable: true, searchable: true },
    { key: 'migrateStatus', label: '迁移一体化', type: 'text', width: 110, inList: true, filterable: true },
    { key: 'sourceDept', label: '来源部门', type: 'text', width: 180, inList: true, filterable: true, searchable: true },
    { key: 'sourceTable', label: '原始表名', type: 'text', width: 200, inList: true, searchable: true },
    { key: 'tableComment', label: '表注释', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'provideType', label: '提供方式', type: 'text', width: 100, inList: true, filterable: true },
    { key: 'fieldCount', label: '字段数', type: 'number', width: 80, inList: true },
    { key: 'fieldsText', label: '表字段', type: 'longtext' },
    { key: 'dataVolume', label: '数据量', type: 'number', width: 120, inList: true },
    { key: 'stgFieldCount', label: 'STG字段数', type: 'number', width: 100 },
    { key: 'storageSize', label: '存储大小', type: 'text', width: 100 },
    { key: 'peerVolume', label: '对端前置库数据量', type: 'text', width: 140 },
    { key: 'updateCycle', label: '更新周期', type: 'select', width: 100, inList: true, filterable: true, options: UPDATE_CYCLE_OPTIONS },
    { key: 'updateMode', label: '前置库更新方式', type: 'select', width: 120, inList: true, filterable: true, options: SYNC_MODE_OPTIONS },
    { key: 'pushStatus', label: '当前数据推送情况', type: 'text', width: 140 },
    { key: 'updatedThisCycle', label: '本周期是否更新', type: 'text', width: 120 },
    { key: 'dataUpdateTime', label: '数据更新时间', type: 'text', width: 150 },
    { key: 'updateFields', label: '数据更新字段', type: 'text', width: 160 },
    { key: 'scheduleConfig', label: '前置库调度配置', type: 'text', width: 140 },
    { key: 'dictIntegrity', label: '字典是否完整', type: 'text', width: 120, filterable: true },
    { key: 'dictSupplemented', label: '字典缺失是否补全', type: 'text', width: 140 },
    { key: 'accessMode', label: '接入方式', type: 'text', width: 110 },
    { key: 'firstVolume', label: '初次接入数据量', type: 'number', width: 130 },
    { key: 'secondVolume', label: '二次接入数据量', type: 'number', width: 130 },
    { key: 'isDictTable', label: '是否为字典表', type: 'text', width: 110 },
    { key: 'collectRequirement', label: '采集要求', type: 'text', width: 140 },
    { key: 'dailyIncrement', label: '日增量', type: 'text', width: 120 },
    { key: 'incrementFlagDesc', label: '增量判断标志说明', type: 'text', width: 160 },
    { key: 'primaryKey', label: '主键', type: 'text', width: 140 },
    { key: 'foreignKey', label: '外键', type: 'text', width: 160 },
    { key: 'singleDeadline', label: '单次截止时间', type: 'text', width: 140 },
    { key: 'owner', label: '责任人', type: 'text', width: 100, inList: true, filterable: true },
    { key: 'remark', label: '备注', type: 'text', width: 200, ellipsis: true },
  ],
};

/** 2. 标准层台账 */
export const STD_META: LedgerMeta = {
  module: 'std',
  name: '标准层台账',
  order: 2,
  labelKey: 'stgEn',
  metrics: [
    { code: 'stgVolume', name: 'STG数据量', unit: '条' },
    { code: 'odsVolume', name: 'ODS数据量', unit: '条' },
    { code: 'errVolume', name: 'ERR数据量', unit: '条' },
  ],
  columns: [
    { key: 'seq', label: '序号', type: 'number', width: 70, inList: true },
    { key: 'stgEn', label: 'STG英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'stgCn', label: 'STG中文名', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'odsEn', label: 'ODS英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'odsCn', label: 'ODS中文名', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'errEn', label: 'ERR英文名', type: 'text', width: 220, searchable: true },
    { key: 'stgVolume', label: 'STG数据量', type: 'number', width: 120, inList: true },
    { key: 'odsVolume', label: 'ODS数据量', type: 'number', width: 120, inList: true },
    { key: 'errVolume', label: 'ERR数据量', type: 'text', width: 120, inList: true },
    { key: 'devDate', label: '开发日期', type: 'text', width: 110, filterable: true },
    { key: 'uncleanReason', label: '未清洗原因', type: 'text', width: 160 },
    { key: 'mdIdRule', label: 'MD_ID取值', type: 'text', width: 180 },
    { key: 'owner', label: '负责人', type: 'text', width: 100, inList: true, filterable: true },
    { key: 'remark', label: '备注', type: 'text', width: 200, ellipsis: true },
  ],
};

/** 3. 明细层台账 */
export const DETAIL_META: LedgerMeta = {
  module: 'detail',
  name: '明细层台账',
  order: 3,
  labelKey: 'odsEn',
  columns: [
    { key: 'odsCn', label: 'ODS表中文名', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'odsEn', label: 'ODS表英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'hiveVolume', label: 'Hive数据量', type: 'number', width: 130, inList: true },
    { key: 'isStream', label: '是否流水表', type: 'text', width: 110, inList: true, filterable: true },
    { key: 'dwdCn', label: 'DWD表中文名', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'dwdEn', label: 'DWD表英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'dwdVolume', label: 'DWD数据量', type: 'number', width: 130, inList: true },
    { key: 'dwsEn', label: 'DWS表英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'dwsVolume', label: 'DWS数据量', type: 'number', width: 130, inList: true },
    { key: 'lastUpdateTime', label: '最后更新时间', type: 'text', width: 140, inList: true },
    { key: 'remark', label: '备注', type: 'text', width: 200, ellipsis: true },
  ],
};

/** 4. 汇总层台账（DWS 求全求准） */
export const DWS_META: LedgerMeta = {
  module: 'dws',
  name: '汇总层台账(DWS)',
  order: 4,
  labelKey: 'enName',
  hasChildren: true,
  childrenLabel: '字段明细',
  columns: [
    { key: 'cnName', label: 'DWS表中文名', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'enName', label: 'DWS表英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'fieldCount', label: '字段数', type: 'number', width: 80, inList: true },
    { key: 'sourceTableCn', label: '来源表中文名', type: 'text', width: 220, inList: true, searchable: true, ellipsis: true },
    { key: 'sourceTableEn', label: '来源表英文名', type: 'text', width: 240, inList: true, searchable: true },
    { key: 'sourceVolume', label: '来源数据量', type: 'number', width: 120, inList: true },
    { key: 'remark', label: '备注', type: 'text', width: 200, ellipsis: true },
  ],
};

/** 5. 主题层台账（ADS） */
export const ADS_META: LedgerMeta = {
  module: 'ads',
  name: '主题层台账',
  order: 5,
  labelKey: 'adsEn',
  columns: [
    { key: 'dwsCn', label: 'DWS表中文名', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'dwsEn', label: 'DWS表英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'dwsVolume', label: 'DWS数据量', type: 'number', width: 130, inList: true },
    { key: 'extractDate', label: '提取日期', type: 'text', width: 120, inList: true },
    { key: 'adsCn', label: '主题表中文名', type: 'text', width: 200, inList: true, searchable: true, ellipsis: true },
    { key: 'adsEn', label: '主题表英文名', type: 'text', width: 220, inList: true, searchable: true },
    { key: 'adsVolume', label: '主题表数据量', type: 'number', width: 130, inList: true },
    { key: 'lastUpdateTime', label: '最后更新时间', type: 'text', width: 140, inList: true },
    { key: 'remark', label: '备注', type: 'text', width: 200, ellipsis: true },
  ],
};

export const LEDGER_METAS: LedgerMeta[] = [
  ACCESS_META,
  STD_META,
  DETAIL_META,
  DWS_META,
  ADS_META,
];

export const LEDGER_META_MAP: Record<string, LedgerMeta> = LEDGER_METAS.reduce(
  (acc, m) => ({ ...acc, [m.module]: m }),
  {},
);
