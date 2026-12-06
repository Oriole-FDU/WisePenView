import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { componentTodos } from './component-todos.js';

const ROOT = /^src\/(?:components|views|layouts)\//;
const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const AUXILIARY = /\.(?:stories|test|spec)(?:\.[jt]sx?|\.module\.(?:scss|css))$/;
const PRIVATE = new Set(['_parts', '_hooks', '_common']);
const FILES = new Set(['index.tsx', 'index.type.ts', 'style.module.scss', 'BUSINESS.md']);
const DIRECTORIES = new Set(['_parts', '_hooks', '_common', 'assets']);
const REACT_WRAPPERS = new Set(['memo', 'forwardRef']);
const PUBLIC_TYPE = /(?:Props|Ref|Handle)$/;
const normalize = (value) => value.split(path.sep).join('/');
const within = (parent, child) => {
  const relative = path.relative(parent, child);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
};
const hasEntry = (directory) => existsSync(path.join(directory, 'index.tsx'));

const resolveImport = (cwd, filename, specifier) => {
  let target;
  if (specifier.startsWith('@/')) target = path.join(cwd, 'src', specifier.slice(2));
  else if (specifier.startsWith('.')) target = path.resolve(path.dirname(filename), specifier);
  else return null;
  return (
    [target, ...['.ts', '.tsx', '.js', '/index.ts', '/index.tsx'].map((ext) => target + ext)].find(
      (candidate) => existsSync(candidate)
    ) ?? target
  );
};

const isFunction = (node) =>
  ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node?.type);
const isTypeDeclaration = (node) =>
  ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'].includes(node?.type);
const isTypeExpression = (node) => ['TSAsExpression', 'TSSatisfiesExpression'].includes(node.type);
const declarationName = (node) => {
  if (node?.type === 'Identifier') return node.name;
  return (
    node?.id?.name ??
    (node?.parent?.type === 'VariableDeclarator' ? node.parent.id.name : undefined)
  );
};
const importSource = (node) => {
  if (node?.parent?.type === 'ImportDeclaration') return node.parent.source;
};

const reactCall = (node, bindings) => {
  if (node.type !== 'CallExpression') return;
  const { callee } = node;
  const reactImport = (identifier) => {
    if (identifier.type !== 'Identifier') return;
    const definition = bindings.get(identifier.name)?.defs[0]?.node;
    if (importSource(definition)?.value === 'react') return definition;
  };
  if (callee.type === 'Identifier') {
    return reactImport(callee)?.imported?.name;
  } else if (callee.type === 'MemberExpression' && !callee.computed) {
    const namespace = reactImport(callee.object);
    if (namespace && namespace.type !== 'ImportSpecifier') return callee.property.name;
  }
};

const isReactWrapper = (node, bindings) => REACT_WRAPPERS.has(reactCall(node, bindings));
const isObjectAssign = ({ type, callee }, bindings) =>
  type === 'CallExpression' &&
  callee.type === 'MemberExpression' &&
  !callee.computed &&
  callee.object.name === 'Object' &&
  callee.property.name === 'assign' &&
  !bindings.has('Object');

const traceBinding = (node, bindings) => {
  const chain = new Set();
  while (node && !chain.has(node)) {
    chain.add(node);
    if (node.type === 'Identifier') node = bindings.get(node.name)?.defs[0]?.node;
    else if (node.type === 'VariableDeclarator') node = node.init;
    else if (isTypeExpression(node) || node.type === 'TSNonNullExpression') node = node.expression;
    else if (isReactWrapper(node, bindings) || isObjectAssign(node, bindings))
      node = node.arguments[0];
    else break;
  }
  return [...chain];
};

const exportedName = (node) => node.name ?? node.value;
const isTypeExport = (node) => node.exportKind === 'type' || node.parent.exportKind === 'type';
const moduleExports = (program) => {
  const exports = [];
  for (const statement of program.body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      exports.push({
        node: statement,
        name: 'default',
        value: statement.declaration,
        typeOnly: isTypeDeclaration(statement.declaration),
      });
    } else if (statement.type === 'ExportAllDeclaration') {
      exports.push({
        node: statement,
        name: statement.exported && exportedName(statement.exported),
        source: statement.source,
        typeOnly: isTypeExport(statement),
      });
    } else if (statement.type === 'ExportNamedDeclaration') {
      const { declaration, source } = statement;
      if (declaration?.type === 'VariableDeclaration') {
        for (const variable of declaration.declarations) {
          if (variable.id.type === 'Identifier')
            exports.push({ node: variable, name: variable.id.name, value: variable });
        }
      } else if (declaration?.id) {
        exports.push({
          node: declaration,
          name: declaration.id.name,
          value: declaration,
          typeOnly: isTypeExport(statement),
        });
      }
      for (const specifier of statement.specifiers) {
        exports.push({
          node: specifier,
          name: exportedName(specifier.exported),
          value: source ? undefined : specifier.local,
          source,
          typeOnly: isTypeExport(specifier),
        });
      }
    }
  }
  return exports;
};

const typeArguments = (node) => {
  if (node.type === 'VariableDeclarator')
    return node.id.typeAnnotation ? [node.id.typeAnnotation.typeAnnotation] : [];
  if (isTypeExpression(node)) return [node.typeAnnotation];
  return node.typeArguments?.params ?? [];
};

const typeOnlyStatement = (node) => {
  if (isTypeDeclaration(node) || node.type === 'EmptyStatement') return true;
  if (node.type === 'ImportDeclaration') return node.importKind === 'type';
  if (node.type === 'ExportDefaultDeclaration') return typeOnlyStatement(node.declaration);
  if (node.type === 'ExportAllDeclaration') return node.exportKind === 'type';
  if (node.type === 'ExportNamedDeclaration') {
    if (node.declaration) return typeOnlyStatement(node.declaration);
    return (
      node.exportKind === 'type' ||
      (!node.source && node.specifiers.every((item) => item.exportKind === 'type'))
    );
  }
  return false;
};

const messages = {
  entry: '组件实现必须使用 PascalCase/index.tsx：{{detail}}。',
  name: '组件目录名和主导出必须一致：{{detail}}。',
  types: '有参数或公开类型契约的组件必须包含 index.type.ts：{{detail}}。',
  publicType: '组件公开 Props／Ref／Handle 类型必须放在 index.type.ts：{{detail}}。',
  typeImport: '组件主参数类型必须通过自身 index.type.ts 定义或显式按类型再导出：{{detail}}。',
  inlineType: '组件参数的公开类型不能内联定义，请移到 index.type.ts：{{detail}}。',
  runtimeType: 'index.type.ts 只能声明、导入或导出类型：{{detail}}。',
  member: '组件根部仅允许入口、类型、按需样式、_parts/_hooks/_common 和附属资源：{{detail}}。',
  privateImport: '不能从组件范围外导入私有 _parts/_hooks/_common：{{detail}}。',
  privateExport: '不能从公开入口转发私有 _parts/_hooks/_common 的运行时值：{{detail}}。',
  privateStyle: '组件私有样式不能被其它组件借用；共享样式放在共同 owner 的 _common：{{detail}}。',
  styleName: '组件自身或 _common 的共享样式统一命名为 style.module.scss：{{detail}}。',
  multiple: '一个组件入口只定义一个 UI 组件，私有子组件请放入 _parts：{{detail}}。',
  invalidTodo: '组件迁移 TODO 必须说明原因并列出仍存在的具体诊断：{{detail}}。',
  staleTodo: '组件迁移 TODO 已无对应诊断，请删除：{{detail}}。',
};

export const componentStructureRule = {
  meta: {
    type: 'problem',
    docs: { description: '组件目录、公开类型和私有依赖契约' },
    schema: [],
    messages,
  },
  create(context) {
    const cwd = context.cwd;
    const filename = context.filename;
    const relative = normalize(path.relative(cwd, filename));
    if (!relative.startsWith('src/') || relative.startsWith('src/components/_shadcn/')) return {};
    const basename = path.basename(filename);
    const directory = path.dirname(filename);
    const isComponentArea = ROOT.test(relative);
    const isEntry = isComponentArea && basename === 'index.tsx';
    const isAuxiliary = AUXILIARY.test(basename);
    const flatTsx =
      isComponentArea &&
      !isEntry &&
      !isAuxiliary &&
      basename.endsWith('.tsx') &&
      !relative.includes('/_common/context/') &&
      !relative.includes('/_context/');
    const todo = componentTodos[relative];
    const seen = new Map();
    const allowed = new Map();
    for (const diagnostic of todo?.diagnostics ?? []) {
      allowed.set(diagnostic, (allowed.get(diagnostic) ?? 0) + 1);
    }
    const sourceRoot = path.join(cwd, 'src');
    const nearestComponent = () => {
      for (let cursor = directory; within(sourceRoot, cursor); cursor = path.dirname(cursor)) {
        if (hasEntry(cursor)) return cursor;
      }
    };
    const report = (node, messageId, detail) => {
      const key = `${messageId}:${detail}`;
      seen.set(key, (seen.get(key) ?? 0) + 1);
      if (seen.get(key) <= (allowed.get(key) ?? 0)) return;
      context.report({ node, messageId, data: { detail } });
    };
    const importTarget = (node, source, exportKind) => {
      if (typeof source !== 'string') return;
      const target = resolveImport(cwd, filename, source);
      if (!target) return;
      const targetRelative = normalize(path.relative(cwd, target));
      if (!ROOT.test(targetRelative) || targetRelative.startsWith('src/components/_shadcn/'))
        return;
      const segments = targetRelative.split('/');
      for (let index = 0; index < segments.length; index += 1) {
        if (!PRIVATE.has(segments[index])) continue;
        const owner = path.join(cwd, ...segments.slice(0, index));
        if (!hasEntry(owner)) continue;
        if (!within(owner, filename)) {
          if (exportKind !== 'binding') report(node, 'privateImport', targetRelative);
          break;
        }
        const fromOwner = path.relative(owner, filename).split(path.sep)[0];
        if (exportKind && !PRIVATE.has(fromOwner)) {
          report(node, 'privateExport', targetRelative);
          break;
        }
      }
      if (exportKind === 'binding') return;
      if (!/\.module\.(?:scss|css)$/.test(target) || AUXILIARY.test(path.basename(target))) return;
      const owner = path.dirname(target);
      const privateStyle = hasEntry(owner);
      if (
        (privateStyle || path.basename(owner) === '_common') &&
        path.basename(target) !== 'style.module.scss'
      ) {
        report(node, 'styleName', targetRelative);
      }
      if (privateStyle && nearestComponent() !== owner) {
        report(node, 'privateStyle', targetRelative);
      }
    };
    const renderFunctions = new Set();
    const renderCalls = [];
    const trackRender = (node) => {
      if (!isEntry && !flatTsx) return;
      let parent = node.parent;
      while (parent && !isFunction(parent)) parent = parent.parent;
      if (parent) renderFunctions.add(parent);
    };
    return {
      ImportDeclaration(node) {
        importTarget(node.source, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) {
          importTarget(
            node.source,
            node.source.value,
            node.specifiers.some((specifier) => !isTypeExport(specifier)) ? 'direct' : undefined
          );
        }
      },
      ExportAllDeclaration(node) {
        importTarget(node.source, node.source.value, isTypeExport(node) ? undefined : 'direct');
      },
      ImportExpression(node) {
        importTarget(node.source, node.source.value);
      },
      TSImportType(node) {
        const source = node.argument?.literal ?? node.argument;
        if (source) importTarget(source, source.value);
      },
      'ReturnStatement[argument.type="Literal"][argument.value=null]': trackRender,
      'ArrowFunctionExpression > Literal.body[value=null]': trackRender,
      'ReturnStatement > CallExpression.argument, ArrowFunctionExpression > CallExpression.body'(
        node
      ) {
        if (isEntry || flatTsx) renderCalls.push(node);
      },
      JSXElement: trackRender,
      JSXFragment: trackRender,
      'Program:exit'(program) {
        // 默认与专题扫描均包含应用入口，用同一规则拒绝已删除文件留下的清单。
        if (relative === 'src/main.tsx') {
          for (const file of Object.keys(componentTodos)) {
            if (!existsSync(path.join(cwd, file))) {
              context.report({ node: program, messageId: 'staleTodo', data: { detail: file } });
            }
          }
        }
        if (isComponentArea && basename === 'index.type.ts') {
          for (const statement of program.body) {
            if (!typeOnlyStatement(statement)) report(statement, 'runtimeType', statement.type);
          }
        }
        if (isEntry || flatTsx) {
          const bindings = context.sourceCode.scopeManager.acquire(program, true).set;
          for (const node of renderCalls) {
            if (['createElement', 'cloneElement'].includes(reactCall(node, bindings)))
              trackRender(node);
          }
          const exports = moduleExports(program).map((item) => {
            const chain = traceBinding(item.value, bindings);
            const implementation = chain.at(-1);
            const source = item.source ?? importSource(implementation);
            const typeOnly =
              item.typeOnly ||
              isTypeDeclaration(implementation) ||
              implementation?.importKind === 'type' ||
              implementation?.parent?.importKind === 'type';
            const wrapped = chain.some((node) => isReactWrapper(node, bindings));
            if (source && !item.source && !typeOnly && !wrapped)
              importTarget(item.node, source.value, 'binding');
            const isDefault = item.name === 'default';
            const name = isDefault ? chain.map(declarationName).find(Boolean) : item.name;
            const renders = wrapped || renderFunctions.has(implementation);
            return {
              ...item,
              chain,
              implementation,
              source,
              typeOnly,
              name,
              isDefault,
              wrapped,
              renders,
            };
          });
          const components = new Map();
          for (const fn of renderFunctions) {
            const name = declarationName(fn);
            if (PASCAL.test(name ?? '')) components.set(fn, { name, node: fn });
          }
          for (const [name, { defs }] of bindings) {
            if (!PASCAL.test(name) || defs[0]?.type !== 'Variable') continue;
            const chain = traceBinding(defs[0].node, bindings);
            const implementation = chain.at(-1);
            if (
              !components.has(implementation) &&
              (renderFunctions.has(implementation) ||
                chain.some((node) => isReactWrapper(node, bindings)))
            )
              components.set(implementation, { name, node: defs[0].node });
          }
          const valueExports = exports.filter((item) => item.value && !item.typeOnly);
          if (flatTsx) {
            for (const {
              renders,
              wrapped,
              isDefault,
              name,
              node,
              implementation,
            } of valueExports) {
              if (!renders || (!wrapped && !isDefault && !PASCAL.test(name ?? ''))) continue;
              if (!components.has(implementation))
                components.set(implementation, { name: name ?? '<anonymous>', node });
            }
            for (const { name, node } of components.values())
              report(node, 'entry', `${relative} (${name})`);
          } else {
            const folder = path.basename(directory);
            const typeFile = path.join(directory, 'index.type.ts');
            const componentExports = valueExports.filter(
              ({ name, renders, wrapped }) => wrapped || (renders && PASCAL.test(name ?? ''))
            );
            const primary =
              valueExports.find(({ isDefault }) => isDefault) ??
              componentExports.find(({ name }) => name === folder) ??
              componentExports[0] ??
              valueExports.find(({ name }) => name === folder) ??
              valueExports.find(({ renders }) => renders);
            const main = primary?.implementation;
            const name = primary?.name ?? '<anonymous>';
            if (!PASCAL.test(folder)) report(program, 'entry', relative);
            if (
              primary &&
              name !== folder &&
              !(primary.isDefault && PASCAL.test(name) && declarationName(main) === folder)
            )
              report(primary.node, 'name', `${folder} -> ${name}`);

            const publicTypes = new Map();
            const isOwnTypeFile = (source) =>
              resolveImport(cwd, filename, source.value) === typeFile;
            const typeExports = exports.filter(({ typeOnly }) => typeOnly);
            for (const item of typeExports) {
              if (!PUBLIC_TYPE.test(item.name ?? '') && item.node.type !== 'ExportAllDeclaration')
                continue;
              if (item.source && isOwnTypeFile(item.source)) continue;
              publicTypes.set(
                isTypeDeclaration(item.implementation) ? item.implementation : item.node,
                item.name ?? item.source.value
              );
            }
            const publicComponents = new Map();
            for (const item of componentExports) publicComponents.set(item.implementation, item);
            if (isFunction(main)) publicComponents.set(main, primary);
            for (const [implementation, item] of publicComponents) {
              if (!components.has(implementation))
                components.set(implementation, { name: item.name ?? folder, node: item.node });
            }
            const checkAnnotation = (annotation, node, componentName, isPublic, isMain) => {
              if (annotation?.type === 'TSTypeLiteral') report(node, 'inlineType', componentName);
              if (
                !isPublic ||
                annotation?.type !== 'TSTypeReference' ||
                annotation.typeName.type !== 'Identifier'
              )
                return;
              const typeName = annotation.typeName.name;
              const definition = bindings.get(typeName)?.defs[0]?.node;
              const source = isMain ? importSource(definition) : undefined;
              if (source && !isOwnTypeFile(source)) {
                report(node, 'typeImport', `${typeName} <- ${source.value}`);
              } else if (isTypeDeclaration(definition) && PUBLIC_TYPE.test(typeName)) {
                publicTypes.set(definition, typeName);
              }
            };
            for (const [fn, component] of components) {
              if (fn !== main && component.name !== name)
                report(component.node, 'multiple', component.name);
              for (const parameter of fn.params ?? []) {
                const binding = parameter.type === 'AssignmentPattern' ? parameter.left : parameter;
                checkAnnotation(
                  binding.typeAnnotation?.typeAnnotation,
                  binding,
                  component.name,
                  publicComponents.has(fn),
                  fn === main
                );
              }
            }
            const mainContracts = new Set(primary?.chain.flatMap(typeArguments));
            const contracts = new Set(mainContracts);
            for (const item of componentExports) {
              for (const annotation of item.chain.flatMap(typeArguments)) {
                if (contracts.has(annotation)) continue;
                contracts.add(annotation);
                checkAnnotation(annotation, annotation, item.name ?? folder, true, false);
              }
            }
            for (const annotation of mainContracts)
              checkAnnotation(annotation, annotation, name, true, true);
            for (const [node, typeName] of publicTypes) report(node, 'publicType', typeName);

            const needsTypes =
              !Array.isArray(main?.params) ||
              main.params.length > 0 ||
              [...components.keys()].some((fn) => fn.params?.length > 0) ||
              typeExports.length > 0 ||
              contracts.size > 0;
            const componentPath = normalize(path.relative(cwd, directory));
            if (needsTypes && !existsSync(typeFile)) report(program, 'types', componentPath);
            for (const item of readdirSync(directory, { withFileTypes: true })) {
              if (item.name.startsWith('.')) continue;
              const allowedMembers = item.isDirectory() ? DIRECTORIES : FILES;
              if (
                allowedMembers.has(item.name) ||
                (!item.isDirectory() && AUXILIARY.test(item.name))
              )
                continue;
              const suffix = item.isDirectory() ? '/' : '';
              report(program, 'member', `${componentPath}/${item.name}${suffix}`);
            }
          }
        }
        if (todo && (!todo.reason?.trim() || !todo.diagnostics?.length)) {
          context.report({ node: program, messageId: 'invalidTodo', data: { detail: relative } });
        }
        for (const [diagnostic, count] of allowed) {
          if ((seen.get(diagnostic) ?? 0) < count)
            context.report({ node: program, messageId: 'staleTodo', data: { detail: diagnostic } });
        }
      },
    };
  },
};

export const componentRules = { 'component-structure': componentStructureRule };
