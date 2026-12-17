export interface ComposerShortcutMatch {
  kind: 'skill' | 'file';
  start: number;
  end: number;
}

/** 仅识别光标前的独立入口符号；邮箱、路径、关键词和选区都保持普通文本。 */
export function matchComposerShortcut(
  value: string,
  selectionStart: number,
  selectionEnd: number
): ComposerShortcutMatch | null {
  if (selectionStart !== selectionEnd || selectionStart < 1 || selectionStart > value.length) {
    return null;
  }
  const start = selectionStart - 1;
  const marker = value[start];
  if (marker !== '/' && marker !== '@') return null;
  if (start > 0 && !/\s/u.test(value[start - 1])) return null;
  if (selectionStart < value.length && !/\s/u.test(value[selectionStart])) return null;
  return { kind: marker === '/' ? 'skill' : 'file', start, end: selectionStart };
}
