const unwrap = (node) => {
  while (
    node &&
    [
      'ChainExpression',
      'TSAsExpression',
      'TSNonNullExpression',
      'TSTypeAssertion',
      'TSInstantiationExpression',
    ].includes(node.type)
  ) {
    node = node.expression;
  }
  return node;
};

const propertyName = (node) => {
  if (!node.computed && node.property.type === 'Identifier') return node.property.name;
  return node.property.type === 'Literal' ? node.property.value : null;
};

// 按实际绑定追踪 ahooks 和局部 const 转发，避免别名漏报、同名参数误报。
const resolveBinding = (rawNode, sourceCode, seen = new Set()) => {
  const node = unwrap(rawNode);
  if (!node) return null;
  if (node.type === 'MemberExpression') {
    const owner = resolveBinding(node.object, sourceCode, seen);
    const name = propertyName(node);
    return (owner === 'ahooks' && name === 'useMemoizedFn') ||
      (owner === 'hook-module' && name === 'default')
      ? 'hook'
      : null;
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
    if (source === 'ahooks') {
      return imported ? (imported === 'useMemoizedFn' ? 'hook' : null) : 'ahooks';
    }
    if (/^ahooks\/(?:es|lib)\/useMemoizedFn(?:\/index(?:\.js)?)?$/.test(source)) {
      if (def.node.type === 'ImportNamespaceSpecifier') return 'hook-module';
      return !imported || imported === 'default' ? 'hook' : null;
    }
    return null;
  }
  if (def.type !== 'Variable' || def.parent.kind !== 'const') return null;
  if (def.node.id.type === 'Identifier') {
    return resolveBinding(def.node.init, sourceCode, seen);
  }
  if (def.node.id.type === 'ObjectPattern') {
    const property = def.node.id.properties.find(
      (item) => item.type === 'Property' && item.value === def.name
    );
    if (!property) return null;
    const name = property.computed ? property.key.value : (property.key.name ?? property.key.value);
    const owner = resolveBinding(def.node.init, sourceCode, seen);
    return (owner === 'ahooks' && name === 'useMemoizedFn') ||
      (owner === 'hook-module' && name === 'default')
      ? 'hook'
      : null;
  }
  return null;
};

export const noMemoizedFnRule = {
  meta: {
    type: 'problem',
    docs: {
      description: '发现 ahooks useMemoizedFn 调用，逐项审查稳定引用与最新闭包需求',
    },
    schema: [],
    messages: {
      forbidden:
        'useMemoizedFn 需要逐项审查：确认稳定引用与最新闭包的实际需求，优先普通函数或调整职责与生命周期。用途说明不能豁免 warning；不要机械替换为 useCallback。',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (resolveBinding(node.callee, context.sourceCode) === 'hook') {
          context.report({ node, messageId: 'forbidden' });
        }
      },
    };
  },
};
