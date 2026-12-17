import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const cacheDir = join(root, 'node_modules/.cache');
await mkdir(cacheDir, { recursive: true });
const tempDir = await mkdtemp(join(cacheDir, 'contract-call-'));

const virtualModules = {
  '@/apis/request': `
    const calls = [];

    export const apiGet = async (endpoint, config, parsePayload) => {
      calls.push({ method: 'GET', endpoint, config });
      return parsePayload(null);
    };
    export const apiPost = async (endpoint, request, config, parsePayload) => {
      calls.push({ method: 'POST', endpoint, request, config });
      return parsePayload(null);
    };
    export const apiPut = async (endpoint, request, config, parsePayload) => {
      calls.push({ method: 'PUT', endpoint, request, config });
      return parsePayload(null);
    };
    export const apiPatch = async (endpoint, request, config, parsePayload) => {
      calls.push({ method: 'PATCH', endpoint, request, config });
      return parsePayload(null);
    };
    export const apiDelete = async (endpoint, config, parsePayload) => {
      calls.push({ method: 'DELETE', endpoint, config });
      return parsePayload(null);
    };
    export const apiGetText = async (endpoint, config, parsePayload) => {
      calls.push({ method: 'GET_TEXT', endpoint, config });
      return parsePayload('');
    };

    export const getCalls = () => calls;
  `,
};

try {
  const outfile = join(tempDir, 'contract-call.mjs');
  await build({
    absWorkingDir: root,
    stdin: {
      contents: `
        import { z } from 'zod';

        import { defineApiContract } from '@/apis/contract';
        import { executeApiContract } from '@/apis/executeApiContract';
        import { EmptyApiRequestSchema, EmptyApiResponseSchema } from '@/apis/schema';
        import { FRONTEND_CLIENT_ERROR } from '@/utils/error';
        import { getCalls } from '@/apis/request';

        export const INTERNAL_STATE_CODE = FRONTEND_CLIENT_ERROR.INTERNAL_STATE;

        const queryRequestSchema = z.strictObject({ id: z.string().min(1) });
        const bodyRequestSchema = z.strictObject({ name: z.string().min(1) });

        const getContract = defineApiContract({
          name: 'GetContract',
          method: 'GET',
          endpoint: '/example',
          requestPlacement: 'query',
          transport: 'json',
          request: queryRequestSchema,
          response: EmptyApiResponseSchema,
        });
        const postContract = defineApiContract({
          name: 'PostContract',
          method: 'POST',
          endpoint: '/example',
          requestPlacement: 'body',
          transport: 'json',
          request: bodyRequestSchema,
          response: EmptyApiResponseSchema,
        });
        const putContract = defineApiContract({
          name: 'PutContract',
          method: 'PUT',
          endpoint: '/example/1',
          requestPlacement: 'body',
          transport: 'json',
          request: bodyRequestSchema,
          response: EmptyApiResponseSchema,
        });
        const pathContract = defineApiContract({
          name: 'UpdateStatus', method: 'PUT', endpoint: '/example/{id}/status',
          requestPlacement: 'query', transport: 'json',
          request: z.strictObject({ id: z.string(), status: z.string() }),
          response: EmptyApiResponseSchema,
        });
        const patchContract = defineApiContract({
          name: 'PatchContract',
          method: 'PATCH',
          endpoint: '/example/1',
          requestPlacement: 'body',
          transport: 'json',
          request: bodyRequestSchema,
          response: EmptyApiResponseSchema,
        });
        const deleteContract = defineApiContract({
          name: 'DeleteContract',
          method: 'DELETE',
          endpoint: '/example/1',
          requestPlacement: 'query',
          transport: 'json',
          request: queryRequestSchema,
          response: EmptyApiResponseSchema,
        });
        const textContract = defineApiContract({
          name: 'TextContract',
          method: 'GET',
          endpoint: '/example/text',
          requestPlacement: 'none',
          transport: 'text',
          request: EmptyApiRequestSchema,
          response: z.string(),
        });
        const sseContract = defineApiContract({
          name: 'SseContract',
          method: 'GET',
          endpoint: '/example/stream',
          requestPlacement: 'none',
          transport: 'sse',
          request: EmptyApiRequestSchema,
          response: EmptyApiResponseSchema,
        });

        export const run = async () => {
          await executeApiContract(getContract, { id: '1' }, { timeout: 1_000 });
          await executeApiContract(postContract, { name: 'demo' });
          await executeApiContract(putContract, { name: 'demo' });
          await executeApiContract(patchContract, { name: 'demo' });
          await executeApiContract(deleteContract, { id: '1' });
          await executeApiContract(textContract, undefined);
          await executeApiContract(pathContract, { id: 'a/b', status: 'PENDING' });
          return getCalls();
        };

        export const runSse = async () => {
          try {
            await executeApiContract(sseContract, undefined);
            return null;
          } catch (error) {
            return error.code;
          }
        };
      `,
      resolveDir: root,
      loader: 'ts',
    },
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    alias: { '@': join(root, 'src') },
    plugins: [
      {
        name: 'contract-call-test-modules',
        setup(buildContext) {
          buildContext.onResolve({ filter: /.*/ }, ({ path }) => {
            if (!Object.hasOwn(virtualModules, path)) return;
            return { path, namespace: 'contract-call-test' };
          });
          buildContext.onLoad({ filter: /.*/, namespace: 'contract-call-test' }, ({ path }) => ({
            contents: virtualModules[path],
            loader: 'js',
          }));
        },
      },
    ],
  });

  const { INTERNAL_STATE_CODE, run, runSse } = await import(pathToFileURL(outfile).href);
  const calls = await run();

  assert.deepEqual(calls, [
    { method: 'GET', endpoint: '/example', config: { timeout: 1_000, params: { id: '1' } } },
    { method: 'POST', endpoint: '/example', request: { name: 'demo' }, config: undefined },
    { method: 'PUT', endpoint: '/example/1', request: { name: 'demo' }, config: undefined },
    { method: 'PATCH', endpoint: '/example/1', request: { name: 'demo' }, config: undefined },
    { method: 'DELETE', endpoint: '/example/1', config: { params: { id: '1' } } },
    { method: 'GET_TEXT', endpoint: '/example/text', config: undefined },
    {
      method: 'PUT',
      endpoint: '/example/a%2Fb/status',
      request: undefined,
      config: { params: { status: 'PENDING' } },
    },
  ]);
  assert.equal(await runSse(), INTERNAL_STATE_CODE);

  console.log('Contract 统一调用与请求位置检查通过');
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
