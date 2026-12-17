import { useInViewport } from 'ahooks';
import { useRef, useState } from 'react';

const VISIBILITY_MARGIN = '400px';

export function useResourceEmbedVisibility(persistent = false) {
  const ref = useRef<HTMLDivElement>(null);
  const [inViewport] = useInViewport(ref, { rootMargin: VISIBILITY_MARGIN });
  const [hasEnteredViewport, setHasEnteredViewport] = useState(false);

  // 交互型嵌入在首次进入可视区后保持挂载，避免滚动离开时丢失本地填写状态。
  if (persistent && inViewport === true && !hasEnteredViewport) {
    setHasEnteredViewport(true);
  }

  return {
    ref,
    visible: inViewport === true || (persistent && hasEnteredViewport),
  };
}
