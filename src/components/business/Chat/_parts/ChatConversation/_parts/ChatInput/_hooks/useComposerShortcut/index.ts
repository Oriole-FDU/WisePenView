import { type KeyboardEvent, type SyntheticEvent, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useChatInputStore, useChatInputStoreApi } from '../../_common/context';
import { matchComposerShortcut } from './shortcutModel';

interface SelectionSnapshot {
  value: string;
  start: number;
  end: number;
  sessionVersion: number;
}

export function useComposerShortcut(disabled: boolean) {
  const store = useChatInputStoreApi();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { value, sessionVersion, isComposing, pickerOpen } = useChatInputStore(
    useShallow((state) => ({
      value: state.value,
      sessionVersion: state.sessionVersion,
      isComposing: state.isComposing,
      pickerOpen:
        state.skillMenuOpen ||
        state.documentPickerOpen ||
        state.otherSkillModalOpen ||
        state.agentOpen ||
        state.attachmentOpen ||
        state.modelOpen,
    }))
  );
  const [selection, setSelection] = useState<SelectionSnapshot | null>(null);
  const [dismissed, setDismissed] = useState<SelectionSnapshot | null>(null);
  const match =
    !disabled &&
    !isComposing &&
    !pickerOpen &&
    selection &&
    selection !== dismissed &&
    selection.value === value &&
    selection.sessionVersion === sessionVersion
      ? matchComposerShortcut(value, selection.start, selection.end)
      : null;

  function handleSelection(event: SyntheticEvent<HTMLTextAreaElement>): void {
    const { value: nextValue, selectionStart, selectionEnd } = event.currentTarget;
    setSelection((current) =>
      current?.value === nextValue &&
      current.start === selectionStart &&
      current.end === selectionEnd &&
      current.sessionVersion === sessionVersion
        ? current
        : { value: nextValue, start: selectionStart, end: selectionEnd, sessionVersion }
    );
  }

  function handleDismiss(): void {
    setDismissed(selection);
    inputRef.current?.focus();
  }

  function handleChange(event: SyntheticEvent<HTMLTextAreaElement>): void {
    setDismissed(null);
    handleSelection(event);
  }

  function handleActivate(): void {
    const state = store.getState();
    if (
      !match ||
      state.value !== value ||
      state.sessionVersion !== sessionVersion ||
      state.isComposing
    )
      return;
    // 提示按钮随后会卸载，先让焦点回到正文，供文件弹窗关闭后恢复。
    inputRef.current?.focus();
    state.setValue(value.slice(0, match.start) + value.slice(match.end));
    setSelection(null);
    if (match.kind === 'skill') state.setSkillMenuOpen(true);
    else state.setDocumentPickerOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
    if (!match || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return false;
    if (event.key === 'Escape') {
      event.preventDefault();
      handleDismiss();
      return true;
    }
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      handleActivate();
      return true;
    }
    return false;
  }

  return {
    inputRef,
    kind: match?.kind,
    handleChange,
    handleSelection,
    handleKeyDown,
    handleActivate,
    handleDismiss,
  };
}
