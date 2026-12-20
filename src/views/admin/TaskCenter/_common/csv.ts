import type { BatchUser } from '@/domains/Admin';
import { IDENTITY } from '@/domains/User';

export const header = ['username', 'identityType', 'realName', 'campusNo', 'email'];
export function csvText(rows: string[][]) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((cell) => {
            const safe = /^\s*[=+@-]|^[\r\n\t]/.test(cell) ? "'" + cell : cell;
            return '"' + safe.replaceAll('"', '""') + '"';
          })
          .join(',')
      )
      .join('\r\n')
  );
}
export function downloadCsv(filename: string, rows: string[][]) {
  const url = URL.createObjectURL(new Blob([csvText(rows)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 引号内允许分隔符、换行和双引号转义。拒绝未闭合或错位引号，避免导入错列。
function parseRows(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = '',
    quoted = false,
    closed = false;
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') + '\n';
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === ',' || c === '\n') {
      row.push(cell.trim());
      cell = '';
      closed = false;
      if (c === '\n') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (closed) return;
    else if (c === '"') {
      if (cell) return;
      quoted = true;
    } else cell += c;
  }
  if (!quoted) return rows;
}
type Issue =
  | 'format'
  | 'header'
  | 'emptyFile'
  | 'columns'
  | 'username'
  | 'identityType'
  | 'campusNo'
  | 'email'
  | 'duplicate'
  | 'readError';
export interface ImportResult {
  users: BatchUser[];
  issue?: Issue;
  row?: number;
}
export function parseUsers(text: string): ImportResult {
  const rows = parseRows(text);
  if (!rows) return { users: [], issue: 'format' };
  const keys = rows.shift();
  if (!keys || keys.length !== header.length || header.some((key, i) => key !== keys[i]))
    return { users: [], issue: 'header' };
  if (!rows.length) return { users: [], issue: 'emptyFile' };
  const users: BatchUser[] = [];
  const names = new Set<string>(),
    numbers = new Set<string>(),
    emails = new Set<string>();
  for (const [index, fields] of rows.entries()) {
    const rowError = (issue: Issue) => ({ users: [], issue, row: index + 2 });
    if (fields.length !== header.length) return rowError('columns');
    const [username, role, realName, campusNo, email] = fields;
    if (!/^(?=.*[a-zA-Z])[a-zA-Z0-9_]{4,20}$/.test(username) || /^\d{5}XH\d{4}$/.test(username))
      return rowError('username');
    if (role !== 'STUDENT' && role !== 'TEACHER') return rowError('identityType');
    if (campusNo && !/^(\d{11}|\d{5}XH\d{4})$/.test(campusNo)) return rowError('campusNo');
    if (email && !/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email))
      return rowError('email');
    if (
      names.has(username.toLowerCase()) ||
      (campusNo && numbers.has(campusNo)) ||
      (email && emails.has(email.toLowerCase()))
    )
      return rowError('duplicate');
    names.add(username.toLowerCase());
    numbers.add(campusNo);
    emails.add(email.toLowerCase());
    users.push({
      username,
      identityType: IDENTITY[role],
      realName: realName || undefined,
      campusNo: campusNo || undefined,
      email: email || undefined,
    });
  }
  return { users };
}
