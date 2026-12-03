import { useInViewport } from 'ahooks';
import { useRef } from 'react';

const VISIBILITY_MARGIN = '400px';

export function useResourceEmbedVisibility() {
  const ref = useRef<HTMLDivElement>(null);
  const [inViewport] = useInViewport(ref, { rootMargin: VISIBILITY_MARGIN });
  return { ref, visible: inViewport === true };
}
