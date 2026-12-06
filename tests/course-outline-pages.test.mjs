import assert from 'node:assert/strict';
import { test } from 'node:test';

import { build } from 'esbuild';

const bundled = await build({
  entryPoints: ['src/layouts/Course/CourseLearningLayout/_common/resourcePages.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const { createCourseResourcePages, findResourceAcrossPages } = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].contents).toString('base64')}`
);

test('自定义顺序跨服务端分页生效，下一步继续进入下一章', async () => {
  const calls = [];
  const pages = createCourseResourcePages(async (nodeId, cursor) => {
    calls.push([nodeId, cursor]);
    const ids = nodeId === 'second' ? ['d'] : cursor ? ['c'] : ['a', 'b'];
    return {
      list: ids.map((resourceId) => ({ resourceId })),
      total: nodeId === 'first' ? 3 : 1,
      nextCursor: nodeId === 'first' && !cursor ? '2' : undefined,
    };
  }, assert.fail);
  const load = (id, cursor) => pages.load(id, cursor, id === 'first' ? ['c', 'b'] : []);
  assert.deepEqual(
    (await load('first')).list.map(({ resourceId }) => resourceId),
    ['c', 'b']
  );
  assert.equal(
    (
      await findResourceAcrossPages(
        ['first', 'second'],
        { nodeId: 'first', resourceId: 'b' },
        load,
        true
      )
    ).resourceId,
    'a'
  );
  assert.equal(
    (
      await findResourceAcrossPages(
        ['first', 'second'],
        { nodeId: 'first', resourceId: 'a' },
        load,
        true
      )
    ).resourceId,
    'd'
  );
  assert.deepEqual(calls, [
    ['first', undefined],
    ['first', '2'],
    ['second', undefined],
  ]);
});
