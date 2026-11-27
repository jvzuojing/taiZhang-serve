export function toStr(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${v.getFullYear()}-${p(v.getMonth() + 1)}-${p(v.getDate())} ${p(v.getHours())}:${p(v.getMinutes())}:${p(v.getSeconds())}`;
  }
  return String(v);
}

export function isEmptyValue(v: unknown): boolean {
  return v === null || v === undefined || v === '';
}

/** 比较新旧值是否等价（统一转字符串比较） */
export function isSameValue(a: unknown, b: unknown): boolean {
  return toStr(a) === toStr(b);
}

export function truncate(v: string, len = 2000): string {
  if (!v) return v;
  return v.length > len ? `${v.slice(0, len)}...(截断)` : v;
}

/** 把逗号/顿号/分号分隔的字段串拆成数组 */
export function splitFields(text: string): string[] {
  if (!text) return [];
  return text
    .split(/[，,、;；\n\r\t]+/)
    .map((s) => s.replace(/^\s*\d+\s*[.。]?\s*/, '').trim())
    .filter((s) => s.length > 0);
}
