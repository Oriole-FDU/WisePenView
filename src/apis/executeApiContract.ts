import type { AxiosRequestConfig } from 'axios';

import { type ApiContract, parseApiRequest, parseApiResponse } from '@/apis/contract';
import { apiDelete, apiGet, apiGetText, apiPatch, apiPost, apiPut } from '@/apis/request';
import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';

const assertSupportedPlacement = (contract: ApiContract<unknown, unknown>): void => {
  const methodHasNoBody = contract.method === 'GET' || contract.method === 'DELETE';
  if (methodHasNoBody && contract.requestPlacement === 'body') {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.INTERNAL_STATE,
      source: 'client',
      meta: {
        reason: `${contract.name} 的 ${contract.method} 请求不允许 body`,
      },
    });
  }
};

const assertSupportedTransport = (contract: ApiContract<unknown, unknown>): void => {
  if (
    contract.transport === 'json' ||
    contract.transport === 'multipart' ||
    contract.transport === 'text'
  ) {
    return;
  }
  throw createError({
    code: FRONTEND_CLIENT_ERROR.INTERNAL_STATE,
    source: 'client',
    meta: {
      reason: `${contract.name} 的 ${contract.transport} transport 不能由 executeApiContract 执行`,
    },
  });
};

/** 路径参数先经过请求 Schema 校验，然后从 query 或 body 中移除。 */
function resolveRequestPath(template: string, request: unknown) {
  if (!template.includes('{')) return { endpoint: template, payload: request };
  const fields = request as Record<string, unknown>;
  const payload = { ...fields };
  const endpoint = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = fields[key];
    if (typeof value !== 'string' || !value) {
      throw createError({
        code: FRONTEND_CLIENT_ERROR.INTERNAL_STATE,
        source: 'client',
        meta: { reason: `缺少路径参数 ${key}` },
      });
    }
    delete payload[key];
    return encodeURIComponent(value);
  });
  return { endpoint, payload };
}

const getRequestParts = (
  contract: ApiContract<unknown, unknown>,
  request: unknown,
  config?: AxiosRequestConfig
): {
  body: unknown;
  config: AxiosRequestConfig | undefined;
} => {
  if (contract.requestPlacement === 'query') {
    return { body: undefined, config: { ...config, params: request } };
  }

  if (contract.requestPlacement === 'body' && contract.queryKeys?.length) {
    const body = { ...(request as Record<string, unknown>) };
    const query: Record<string, unknown> = {};
    for (const key of contract.queryKeys) {
      query[key] = body[key];
      delete body[key];
    }
    return { body, config: { ...config, params: query } };
  }

  return {
    body: contract.requestPlacement === 'body' ? request : undefined,
    config,
  };
};

/**
 * 按 Contract 元数据完成请求校验、调用、envelope 解包和响应校验。
 * API 层只保留业务参数与 Contract，不重复手写 parse 顺序和 HTTP 方法。
 */
export async function executeApiContract<Request, Response>(
  contract: ApiContract<Request, Response>,
  value: unknown,
  config?: AxiosRequestConfig
): Promise<Response> {
  assertSupportedPlacement(contract);
  assertSupportedTransport(contract);
  const request = parseApiRequest(contract, value);
  const { endpoint, payload } = resolveRequestPath(contract.endpoint, request);
  const requestParts = getRequestParts(contract, payload, config);
  const requestConfig = requestParts.config;

  const parseResponse = (payload: unknown): Response => parseApiResponse(contract, payload);
  if (contract.transport === 'text') {
    if (contract.method !== 'GET') {
      throw createError({
        code: FRONTEND_CLIENT_ERROR.INTERNAL_STATE,
        source: 'client',
        meta: {
          reason: `${contract.name} 的文本 transport 仅支持 GET`,
        },
      });
    }
    return apiGetText(endpoint, requestConfig, parseResponse);
  }

  switch (contract.method) {
    case 'GET':
      return apiGet(endpoint, requestConfig, parseResponse);
    case 'POST':
      return apiPost(endpoint, requestParts.body, requestConfig, parseResponse);
    case 'PUT':
      return apiPut(endpoint, requestParts.body, requestConfig, parseResponse);
    case 'PATCH':
      return apiPatch(endpoint, requestParts.body, requestConfig, parseResponse);
    case 'DELETE':
      return apiDelete(endpoint, requestConfig, parseResponse);
  }
}
