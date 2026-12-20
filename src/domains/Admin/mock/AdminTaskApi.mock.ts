import { mockPage, mockResponse } from '@/domains/_shared/mock/response';
import { createError } from '@/utils/error';

import type { AdminTaskApi as TaskApi } from '../apis/AdminTaskApi';
import type { BatchTask, TaskDraft } from '../entity/task';

type Item = Awaited<ReturnType<typeof TaskApi.listTaskItems>>['list'][number];
interface RecordSet {
  task: BatchTask;
  items: Item[];
  nextTick: number;
}
const records: RecordSet[] = [];
let sequence = 1000;
function create(draft: TaskDraft) {
  const taskId = String(++sequence);
  const createTime = Date.now();
  const targets =
    draft.type === 'USER_REGISTER'
      ? draft.meta.users.map(({ username }) => ({ username }))
      : draft.meta.targetUserIds.map((id) => ({ targetUserIds: [id] }));
  const items: Item[] = targets.map((meta, i) => ({
    taskId,
    itemId: taskId + String(i + 1),
    meta,
    result: {},
    status: 'PENDING',
    createTime,
    startTime: null,
    finishTime: null,
    errorCode: null,
    errorMessage: null,
  }));
  const task: BatchTask = {
    taskId,
    name: draft.name,
    type: draft.type,
    status: 'CREATED',
    operatorUserId: '100',
    createTime,
    startTime: null,
    finishTime: null,
    totalCount: items.length,
    pendingCount: items.length,
    runningCount: 0,
    successCount: 0,
    failedCount: 0,
  };
  const record = { task, items, nextTick: 0 };
  records.unshift(record);
  return record;
}
function update({ task, items }: RecordSet) {
  task.pendingCount = items.filter((i) => i.status === 'PENDING').length;
  task.runningCount = items.filter((i) => i.status === 'RUNNING').length;
  task.failedCount = items.filter((i) => i.status === 'FAILED').length;
  task.successCount = items.length - task.pendingCount - task.runningCount - task.failedCount;
  if (!task.pendingCount && !task.runningCount) {
    task.finishTime = Date.now();
    task.status =
      task.failedCount === 0 ? 'SUCCEEDED' : task.successCount ? 'PARTIAL_SUCCESS' : 'FAILED';
  }
}
function tick(row: RecordSet) {
  const { task, items } = row;
  if (Date.now() < row.nextTick || !['PENDING', 'RUNNING', 'PAUSING'].includes(task.status)) return;
  row.nextTick = Date.now() + 2000;
  for (const item of items.filter((i) => i.status === 'RUNNING')) {
    item.status = 'SUCCEEDED';
    item.finishTime = Date.now();
    item.result =
      task.type === 'USER_REGISTER'
        ? { userId: item.itemId }
        : { targetResourceId: 'mock-' + item.itemId };
  }
  if (task.status === 'PAUSING') task.status = 'PAUSED';
  else {
    task.status = 'RUNNING';
    for (const item of items.filter((i) => i.status === 'PENDING').slice(0, 5)) {
      item.status = 'RUNNING';
      item.startTime = Date.now();
    }
  }
  update(row);
}
function get(id: string) {
  const row = records.find((r) => r.task.taskId === id);
  if (!row) throw createError({ code: 2211, source: 'api', serverMsg: '批量任务不存在' });
  return row;
}
function check(task: BatchTask, states: BatchTask['status'][]) {
  if (!states.includes(task.status))
    throw createError({ code: 2231, source: 'api', serverMsg: '任务状态已变化' });
}
const sample = create({
  name: '课程笔记分发',
  type: 'RESOURCE_FORK',
  meta: {
    sourceResourceId: 'mock-note',
    targetUserIds: Array.from({ length: 25 }, (_, i) => String(500 + i)),
    targetFolderPath: [],
    createFolderIfAbsent: true,
  },
});
sample.task.startTime = Date.now();
sample.items.forEach((item, index) => {
  item.startTime = Date.now();
  item.finishTime = Date.now();
  if (index % 6 === 0) {
    item.status = 'FAILED';
    item.errorCode = 2212;
    item.errorMessage = '批量任务目标用户不存在';
  } else {
    item.status = 'SUCCEEDED';
    item.result = { targetResourceId: 'mock-' + item.itemId };
  }
});
update(sample);
create({
  name: '新学期账号导入',
  type: 'USER_REGISTER',
  meta: {
    users: Array.from({ length: 12 }, (_, i) => ({ username: 'sample_' + i, identityType: 1 })),
  },
});
export const AdminTaskApi: typeof TaskApi = {
  listTasks: (query) => {
    records.forEach(tick);
    return mockResponse(
      mockPage(
        records
          .map((r) => r.task)
          .filter(
            (task) =>
              (!query.taskId || query.taskId === task.taskId) &&
              (!query.status || task.status === query.status) &&
              (!query.type || task.type === query.type)
          ),
        query
      )
    );
  },
  getTaskInfo: async ({ taskId }) => {
    const row = get(taskId);
    tick(row);
    return mockResponse(row.task);
  },
  listTaskItems: async (query) => {
    const row = get(query.taskId);
    tick(row);
    return mockResponse(
      mockPage(
        row.items.filter((i) => !query.status || i.status === query.status),
        query
      )
    );
  },
  createTask: (draft) => mockResponse(create(draft).task.taskId),
  startTask: async ({ taskId }) => {
    const row = get(taskId);
    check(row.task, ['CREATED', 'PAUSING', 'PAUSED', 'RUNNING', 'PENDING']);
    row.task.startTime ??= Date.now();
    row.task.status = 'PENDING';
    return mockResponse(null);
  },
  stopTask: async ({ taskId }) => {
    const row = get(taskId);
    check(row.task, ['PENDING', 'RUNNING', 'PAUSING', 'PAUSED']);
    row.task.status = 'PAUSING';
    return mockResponse(null);
  },
  deleteTask: async ({ taskId }) => {
    const row = get(taskId);
    check(row.task, ['CREATED', 'PAUSED', 'SUCCEEDED', 'PARTIAL_SUCCESS', 'FAILED']);
    records.splice(records.indexOf(row), 1);
    return mockResponse(null);
  },
};
