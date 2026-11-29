const reactEffects = new Set(['useEffect', 'useLayoutEffect', 'useInsertionEffect']);
const wrappedEffects = new Set([
  'useMount',
  'useUnmount',
  'useUpdateEffect',
  'useUpdateLayoutEffect',
  'useAsyncEffect',
  'useDeepCompareEffect',
  'useDeepCompareLayoutEffect',
]);

const unwrap = (node) => {
  while (
    node &&
    ['ChainExpression', 'TSAsExpression', 'TSNonNullExpression', 'TSTypeAssertion'].includes(
      node.type
    )
  ) {
    node = node.expression;
  }
  return node;
};

const propertyName = (node) => {
  if (!node.computed && node.property.type === 'Identifier') return node.property.name;
  return node.property.type === 'Literal' && typeof node.property.value === 'string'
    ? node.property.value
    : null;
};

// 只追踪静态 import 和局部 const 绑定；使用作用域变量，避免同名参数产生误报。
const resolveImport = (rawNode, sourceCode, seen = new Set()) => {
  const node = unwrap(rawNode);
  if (!node) return null;
  if (node.type === 'MemberExpression') {
    const owner = resolveImport(node.object, sourceCode, seen);
    const name = propertyName(node);
    return owner?.name === '*' && name ? { source: owner.source, name } : null;
  }
  if (node.type !== 'Identifier') return null;

  let scope = sourceCode.getScope(node);
  while (scope && !scope.set.has(node.name)) scope = scope.upper;
  const variable = scope?.set.get(node.name);
  if (!variable || seen.has(variable) || variable.defs.length !== 1) return null;
  seen.add(variable);
  const def = variable.defs[0];
  if (def.type === 'ImportBinding') {
    const source = def.parent.source.value;
    const imported =
      def.node.type === 'ImportSpecifier'
        ? (def.node.imported.name ?? def.node.imported.value)
        : null;
    if (imported && imported !== 'default') {
      return { source, name: imported };
    }
    if (def.node.type === 'ImportNamespaceSpecifier' || source === 'react') {
      return { source, name: '*' };
    }
    const match = /^ahooks\/(?:es|lib)\/([^/]+)(?:\/index(?:\.js)?)?$/.exec(source);
    return match ? { source: 'ahooks', name: match[1] } : null;
  }
  if (def.type !== 'Variable' || def.parent.kind !== 'const') return null;
  if (def.node.id.type === 'Identifier') {
    return resolveImport(def.node.init, sourceCode, seen);
  }
  if (def.node.id.type === 'ObjectPattern') {
    const owner = resolveImport(def.node.init, sourceCode, seen);
    const property = def.node.id.properties.find(
      (item) => item.type === 'Property' && item.value === def.name && !item.computed
    );
    const name = property?.key.name ?? property?.key.value;
    return owner?.name === '*' && typeof name === 'string' ? { source: owner.source, name } : null;
  }
  return null;
};

const isFunction = (node) =>
  ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node?.type);

const variableFor = (node, sourceCode) => {
  if (node?.type !== 'Identifier') return null;
  let scope = sourceCode.getScope(node);
  while (scope && !scope.set.has(node.name)) scope = scope.upper;
  return scope?.set.get(node.name);
};

const localFunction = (rawNode, sourceCode, seen = new Set()) => {
  const node = unwrap(rawNode);
  if (isFunction(node)) return node;
  const variable = variableFor(node, sourceCode);
  if (!variable || seen.has(variable) || variable.defs.length !== 1) return null;
  seen.add(variable);
  const def = variable.defs[0];
  if (def.type === 'FunctionName') return def.node;
  if (def.type === 'Variable' && def.parent.kind === 'const') {
    return localFunction(def.node.init, sourceCode, seen);
  }
  return null;
};

const walk = (node, sourceCode, visit) => {
  if (!node) return;
  visit(node);
  for (const key of sourceCode.visitorKeys[node.type] ?? []) {
    const children = Array.isArray(node[key]) ? node[key] : [node[key]];
    for (const child of children) {
      // 注册的订阅回调和 cleanup 不是 Effect setup 直接发出的命令。
      if (child && !isFunction(child)) walk(child, sourceCode, visit);
    }
  }
};

const containingFunction = (node) => {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isFunction(parent)) return parent;
  }
  return null;
};

const isReactCall = (node, name, sourceCode) => {
  if (node?.type !== 'CallExpression') return false;
  const binding = resolveImport(node.callee, sourceCode);
  return binding?.source === 'react' && binding.name === name;
};

const isEffect = (node, sourceCode) => {
  const binding = resolveImport(node.callee, sourceCode);
  return (
    (binding?.source === 'react' && reactEffects.has(binding.name)) ||
    (binding?.source === 'ahooks' && wrappedEffects.has(binding.name))
  );
};

const isDomRefCall = (rawNode) => {
  let node = unwrap(rawNode);
  while (node?.type === 'MemberExpression') {
    if (propertyName(node) === 'current') return true;
    node = unwrap(node.object);
  }
  return false;
};

const noEventEffectRelayRule = {
  meta: {
    type: 'problem',
    docs: { description: '禁止异步事件通过布尔完成标志与 Effect 中继后续命令' },
    schema: [],
    messages: {
      relay:
        '异步操作在 await 后写入 {{name}}，此 Effect 又读取它执行后续调用。请在事件或成功回调中继续执行，由共同父层显式连接能力；见 agent/docs/component-event-chain.md。',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    const states = [];
    const effects = [];

    return {
      VariableDeclarator(node) {
        if (
          node.id.type !== 'ArrayPattern' ||
          node.id.elements[0]?.type !== 'Identifier' ||
          node.id.elements[1]?.type !== 'Identifier' ||
          !isReactCall(unwrap(node.init), 'useState', sourceCode)
        )
          return;
        const initial = unwrap(node.init).arguments[0];
        if (initial?.type !== 'Literal' || typeof initial.value !== 'boolean') return;
        states.push({
          value: variableFor(node.id.elements[0], sourceCode),
          setter: variableFor(node.id.elements[1], sourceCode),
        });
      },
      CallExpression(node) {
        if (isEffect(node, sourceCode)) effects.push(node);
      },
      'Program:exit'() {
        for (const { value, setter } of states) {
          if (!value || !setter) continue;
          const writtenAfterAwait = setter.references.some(({ identifier }) => {
            const call = identifier.parent;
            if (call.type !== 'CallExpression' || call.callee !== identifier) return false;
            const argument = unwrap(call.arguments[0]);
            if (argument?.type !== 'Literal' || typeof argument.value !== 'boolean') return false;
            const fn = containingFunction(call);
            if (!fn?.async) return false;
            if (effects.some((effect) => localFunction(effect.arguments[0], sourceCode) === fn)) {
              return false;
            }
            let awaited = false;
            walk(fn.body, sourceCode, (node) => {
              if (node.type === 'AwaitExpression' && node.range[1] < call.range[0]) awaited = true;
            });
            return awaited;
          });
          if (!writtenAfterAwait) continue;

          for (const effect of effects) {
            const callback = localFunction(effect.arguments[0], sourceCode);
            if (!callback) continue;
            let readsFlag = false;
            let hasCommand = false;
            let hasCleanup = false;
            walk(callback.body, sourceCode, (node) => {
              if (
                node.type === 'Identifier' &&
                value.references.some((ref) => ref.identifier === node && ref.isRead())
              )
                readsFlag = true;
              if (node.type === 'ReturnStatement' && node.argument) {
                const result = unwrap(node.argument);
                if (
                  isFunction(result) ||
                  (result.type !== 'Literal' &&
                    !(result.type === 'Identifier' && result.name === 'undefined'))
                ) {
                  hasCleanup = true;
                }
              }
              if (node.type !== 'CallExpression') return;
              const callee = unwrap(node.callee);
              if (variableFor(callee, sourceCode) === setter || isDomRefCall(callee)) return;
              if (
                callee.type === 'Identifier' &&
                ['Boolean', 'Number', 'String'].includes(callee.name) &&
                !variableFor(callee, sourceCode)
              )
                return;
              hasCommand = true;
            });
            if (readsFlag && hasCommand && !hasCleanup) {
              context.report({ node: effect, messageId: 'relay', data: { name: value.name } });
            }
          }
        }
      },
    };
  },
};

export const eventChainRules = { 'no-event-effect-relay': noEventEffectRelayRule };
