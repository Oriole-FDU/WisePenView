import useInfiniteScroll from 'ahooks/es/useInfiniteScroll';
import type {
  Data as UseInfiniteScrollData,
  InfiniteScrollOptions,
  Service as UseInfiniteScrollService,
} from 'ahooks/es/useInfiniteScroll/types';
import usePagination from 'ahooks/es/usePagination';
import type {
  Data as UsePaginationData,
  PaginationOptions,
  PaginationResult,
  Params as UsePaginationParams,
  Service as UsePaginationService,
} from 'ahooks/es/usePagination/types';
import useRequest from 'ahooks/es/useRequest';
import type {
  Options as UseRequestOptions,
  Result as UseRequestResult,
  Service as UseRequestService,
} from 'ahooks/es/useRequest/src/types';

import { reportError, type ReportErrorOptions } from '@/utils/error';

interface UseApiErrorOptions<TParams extends unknown[]> {
  errorReport?: ReportErrorOptions;
  onErrorEffect?: (error: Error, params: TParams) => void;
  showErrorToast?: boolean;
}

type UseApiOptions<TData, TParams extends unknown[]> = UseRequestOptions<TData, TParams> &
  UseApiErrorOptions<TParams>;

type UseApiPaginationOptions<
  TData extends UsePaginationData,
  TParams extends UsePaginationParams,
> = PaginationOptions<TData, TParams> & UseApiErrorOptions<TParams>;

type UseApiInfiniteScrollOptions<TData extends UseInfiniteScrollData> =
  InfiniteScrollOptions<TData> & UseApiErrorOptions<[]>;

type UseApiErrorHandlerOptions<TParams extends unknown[]> = UseApiErrorOptions<TParams> &
  Pick<UseRequestOptions<unknown, TParams>, 'onError'>;

type UseApiResult<TData, TParams extends unknown[]> = UseRequestResult<TData, TParams> & {
  empty: boolean;
  hasError: boolean;
  loaded: boolean;
};

const isApiDataEmpty = <TData>(data: TData | undefined): boolean => {
  if (data == null) return true;
  if (Array.isArray(data)) return data.length === 0;
  return false;
};

/** 所有 useApi 消费到的错误都进入统一遥测；已观测的请求或客户端错误会自动去重。 */
const handleApiError = <TParams extends unknown[]>(
  error: Error,
  params: TParams,
  { errorReport, onError, onErrorEffect, showErrorToast = true }: UseApiErrorHandlerOptions<TParams>
): void => {
  reportError(error, {
    ...errorReport,
    toast: onError || !showErrorToast ? 'silence' : errorReport?.toast,
  });
  (onError ?? onErrorEffect)?.(error, params);
};

export function useApi<TData, TParams extends unknown[]>(
  service: UseRequestService<TData, TParams>,
  options: UseApiOptions<TData, TParams> = {}
): UseApiResult<TData, TParams> {
  const { errorReport, onError, onErrorEffect, showErrorToast, ...restOptions } = options;
  const request = useRequest<TData, TParams>(service, {
    ...restOptions,
    onError: (error, params) =>
      handleApiError(error, params, {
        errorReport,
        onError,
        onErrorEffect,
        showErrorToast,
      }),
  });

  return {
    ...request,
    empty: !request.loading && !request.error && isApiDataEmpty(request.data),
    hasError: Boolean(request.error),
    loaded: !request.loading && !request.error && request.data !== undefined,
  };
}

export function useApiPagination<
  TData extends UsePaginationData,
  TParams extends UsePaginationParams,
>(
  service: UsePaginationService<TData, TParams>,
  options: UseApiPaginationOptions<TData, TParams> = {}
): PaginationResult<TData, TParams> {
  const { errorReport, onError, onErrorEffect, showErrorToast, ...restOptions } = options;
  return usePagination<TData, TParams>(service, {
    ...restOptions,
    onError: (error, params) =>
      handleApiError(error, params, {
        errorReport,
        onError,
        onErrorEffect,
        showErrorToast,
      }),
  });
}

export function useApiInfiniteScroll<TData extends UseInfiniteScrollData>(
  service: UseInfiniteScrollService<TData>,
  options: UseApiInfiniteScrollOptions<TData> = {}
) {
  const { errorReport, onError, onErrorEffect, showErrorToast, ...restOptions } = options;
  return useInfiniteScroll<TData>(service, {
    ...restOptions,
    onError: (error) =>
      handleApiError(error, [], {
        errorReport,
        onError,
        onErrorEffect,
        showErrorToast,
      }),
  });
}
