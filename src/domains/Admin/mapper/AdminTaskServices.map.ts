import type { ApiContractResponse } from '@/apis/contract';

import type { AdminListTaskItemsApiContract } from '../apis/AdminTaskApi.contract';
import type { TaskItem, TaskPage } from '../entity/task';

export function mapTaskItems(
  data: ApiContractResponse<typeof AdminListTaskItemsApiContract>
): TaskPage<TaskItem> {
  return {
    ...data,
    list: data.list.map(({ meta, result, ...item }) => ({
      ...item,
      target: 'username' in meta ? meta.username : meta.targetUserIds[0],
      resultId: result.userId ?? result.targetResourceId,
    })),
  };
}
