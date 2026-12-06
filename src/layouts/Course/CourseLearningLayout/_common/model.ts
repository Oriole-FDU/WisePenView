import type { CourseOutlineNode, CourseOutlineResourceNode } from '@/domains/Course';

export interface CourseOutlineResourcePageState {
  loaded: boolean;
  loading: boolean;
  retrying: boolean;
  loadedCount: number;
  total: number;
  nextCursor?: string;
  failedCursor?: string;
  failed: boolean;
}

export const findOutlineNode = (
  nodes: CourseOutlineNode[],
  nodeId: string
): CourseOutlineNode | undefined => {
  for (const node of nodes) {
    if (node.nodeId === nodeId) return node;
    if (node.nodeType !== 'RESOURCE') {
      const child = findOutlineNode(node.children, nodeId);
      if (child) return child;
    }
  }
  return undefined;
};

export const findOutlineResourceByResourceId = (
  nodes: CourseOutlineNode[],
  resourceId: string
): CourseOutlineResourceNode | undefined => {
  for (const node of nodes) {
    if (node.nodeType === 'RESOURCE') {
      if (node.resourceId === resourceId) return node;
      continue;
    }
    const child = findOutlineResourceByResourceId(node.children, resourceId);
    if (child) return child;
  }
  return undefined;
};

export function findOutlinePath(nodes: CourseOutlineNode[], id: string): string[] {
  for (const node of nodes) {
    if (node.nodeType === 'RESOURCE') continue;
    if (node.nodeId === id) return [id];
    const children = findOutlinePath(node.children, id);
    if (children.length) return [node.nodeId, ...children];
  }
  return [];
}

export const filterCourseOutline = (
  nodes: CourseOutlineNode[],
  normalizedQuery: string
): CourseOutlineNode[] => {
  if (!normalizedQuery) return nodes;
  const filtered: CourseOutlineNode[] = [];
  for (const node of nodes) {
    if (node.nodeType === 'RESOURCE') {
      if (node.title.toLocaleLowerCase().includes(normalizedQuery)) filtered.push(node);
      continue;
    }
    const children = filterCourseOutline(node.children, normalizedQuery);
    if (node.title.toLocaleLowerCase().includes(normalizedQuery) || children.length > 0) {
      filtered.push({ ...node, children });
    }
  }
  return filtered;
};
