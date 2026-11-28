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

const effectBoundaryRule = {
  meta: {
    type: 'suggestion',
    docs: { description: '统一审查原生 Effect 与通用生命周期包装的职责边界' },
    schema: [],
    messages: {
      raw: '{{name}} 需要审查同步边界：事件留在事件链，派生值在渲染计算，真实外部同步由具名能力 Hook 管理依赖与清理。见 component-hooks.md；搬文件或改用生命周期包装不算完成。',
      wrapped:
        '{{name}} 隐藏了副作用的触发条件；请按事件、查询或外部同步能力表达意图。通用生命周期包装不作为 useEffect 的替代规范。见 component-hooks.md。',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const binding = resolveImport(node.callee, context.sourceCode);
        if (!binding) return;
        if (binding.source === 'react' && reactEffects.has(binding.name)) {
          context.report({ node, messageId: 'raw', data: { name: binding.name } });
        } else if (binding.source === 'ahooks' && wrappedEffects.has(binding.name)) {
          context.report({ node, messageId: 'wrapped', data: { name: binding.name } });
        }
      },
    };
  },
};

export const hookRules = { 'effect-boundary': effectBoundaryRule };
