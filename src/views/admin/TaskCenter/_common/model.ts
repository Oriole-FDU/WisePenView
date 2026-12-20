import type { TaskState } from '@/domains/Admin';
export function active(status: TaskState) {
  return status === 'PENDING' || status === 'RUNNING' || status === 'PAUSING';
}
export function actions(status: TaskState) {
  switch (status) {
    case 'CREATED':
      return ['start', 'remove'] as const;
    case 'PENDING':
    case 'RUNNING':
      return ['pause'] as const;
    case 'PAUSING':
      return ['resume'] as const;
    case 'PAUSED':
      return ['resume', 'remove'] as const;
    default:
      return ['remove'] as const;
  }
}
export function validId(value: string) {
  return /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
}
export function date(value: number | null) {
  return value === null ? '—' : new Date(value).toLocaleString();
}
