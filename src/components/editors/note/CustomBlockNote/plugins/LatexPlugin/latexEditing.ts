import { createExtension } from '@blocknote/core';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

import { sanitizeLatexInput } from './latexInput';

type LatexNodeType = 'math' | 'inlineMath';

export interface LatexEditingSession {
  id: string;
  nodeType: LatexNodeType;
  pos: number;
  value: string;
}

export const latexEditingKey = new PluginKey<LatexEditingSession | null>('noteLatexEditing');

/** 编辑会话只存在于当前编辑器；事务 metadata 不进入正文、协同属性或撤销内容。 */
export function beginLatexEditing(tr: Transaction, nodeType: LatexNodeType, pos: number) {
  return tr.setMeta(latexEditingKey, {
    id: crypto.randomUUID(),
    nodeType,
    pos,
    value: sanitizeLatexInput(String(tr.doc.nodeAt(pos)?.attrs.expression ?? '')),
  } satisfies LatexEditingSession);
}

export function updateLatexDraft(view: EditorView, sessionId: string, value: string): void {
  const session = latexEditingKey.getState(view.state);
  if (!view.editable || session?.id !== sessionId) return;
  view.dispatch(
    view.state.tr
      .setMeta(latexEditingKey, { ...session, value } satisfies LatexEditingSession)
      .setMeta('addToHistory', false)
  );
}

export function openMathBlockEditor(view: EditorView, blockId: string): void {
  if (!view.editable) return;
  let position: number | undefined;
  view.state.doc.descendants((node, pos, parent) => {
    if (node.type.name === 'math' && parent?.attrs.id === blockId) position = pos;
  });
  if (position === undefined) return;
  view.dispatch(beginLatexEditing(view.state.tr, 'math', position).setMeta('addToHistory', false));
}

export function openInlineMathEditor(view: EditorView, shell: HTMLElement): void {
  if (!view.editable) return;
  let position: number | undefined;
  view.state.doc.descendants((node, pos) => {
    if (node.type.name === 'inlineMath' && view.nodeDOM(pos)?.contains(shell)) position = pos;
  });
  if (position === undefined) return;
  view.dispatch(
    beginLatexEditing(view.state.tr, 'inlineMath', position).setMeta('addToHistory', false)
  );
}

export function closeLatexEditor(view: EditorView, sessionId: string): void {
  if (latexEditingKey.getState(view.state)?.id !== sessionId) return;
  view.dispatch(view.state.tr.setMeta(latexEditingKey, null).setMeta('addToHistory', false));
}

export const createLatexEditingExtension = () =>
  createExtension(() => ({
    key: 'noteLatexEditing',
    prosemirrorPlugins: [
      new Plugin<LatexEditingSession | null>({
        key: latexEditingKey,
        state: {
          init: () => null,
          apply: (tr, previous) => {
            const requested: LatexEditingSession | null | undefined = tr.getMeta(latexEditingKey);
            if (requested !== undefined) {
              return requested && tr.doc.nodeAt(requested.pos)?.type.name === requested.nodeType
                ? requested
                : null;
            }
            if (!previous || !tr.docChanged) return previous;
            const mapped = tr.mapping.mapResult(previous.pos, 1);
            if (mapped.deleted || tr.doc.nodeAt(mapped.pos)?.type.name !== previous.nodeType) {
              return null;
            }
            return mapped.pos === previous.pos ? previous : { ...previous, pos: mapped.pos };
          },
        },
        view: () => ({
          update: (view) => {
            const session = latexEditingKey.getState(view.state);
            if (!view.editable && session) closeLatexEditor(view, session.id);
          },
        }),
      }),
    ],
  }))();
