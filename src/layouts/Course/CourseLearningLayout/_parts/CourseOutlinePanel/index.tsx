import { BookOpen, Check, ChevronDown, ChevronRight, Circle, FileText, Search } from 'lucide-react';
import { useState } from 'react';
import { Button, Tree, TreeItem, TreeItemContent } from 'react-aria-components';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { Spin } from '@/components/base/Feedback';
import type { CourseOutlineNode } from '@/domains/Course';

import { findOutlineNode, findOutlinePath } from '../../_common/model';
import type { CourseOutlinePanelProps } from './index.type';
import styles from './style.module.scss';

const collectContainerIds = (nodes: CourseOutlineNode[]): string[] =>
  nodes.flatMap((node) =>
    node.nodeType === 'RESOURCE' ? [] : [node.nodeId, ...collectContainerIds(node.children)]
  );

const findNodePath = (nodes: CourseOutlineNode[], id: string): string[] => {
  for (const node of nodes) {
    if (node.nodeId === id) return [id];
    if (node.nodeType !== 'RESOURCE') {
      const path = findNodePath(node.children, id);
      if (path.length) return [node.nodeId, ...path];
    }
  }
  return [];
};

function CourseOutlinePanel({
  nodes,
  allNodes,
  query,
  selectedId,
  selectedChapterId,
  stateContent,
  resourcePageStateMap,
  onSelect,
  onQueryChange,
  onExpand,
  onLoadMore,
}: CourseOutlinePanelProps) {
  const { t } = useTranslation('course');
  const [hoveredId, setHoveredId] = useState<string>();
  const [expansion, setExpansion] = useState<{ keys: Set<string | number>; chapterId?: string }>({
    keys: new Set(),
  });
  const activePath =
    selectedChapterId && selectedChapterId !== expansion.chapterId
      ? findOutlinePath(allNodes, selectedChapterId)
      : [];
  const expandedKeys = new Set([...expansion.keys, ...activePath]);
  const normalizedQuery = query.trim();
  const [searchExpansion, setSearchExpansion] = useState<{
    query: string;
    keys: Set<string | number>;
  }>();
  const displayedExpandedKeys = normalizedQuery
    ? searchExpansion?.query === normalizedQuery
      ? searchExpansion.keys
      : new Set(collectContainerIds(nodes))
    : expandedKeys;

  const selectedPath = new Set([
    ...(selectedId ? findNodePath(nodes, selectedId) : []),
    ...(hoveredId ? findNodePath(nodes, hoveredId) : []),
  ]);
  const selectNode = (id: string) => {
    if (!normalizedQuery) {
      setExpansion({ keys: new Set(displayedExpandedKeys), chapterId: selectedChapterId });
    }
    onSelect(id);
  };

  const renderGuides = (
    depth: number,
    ancestors: boolean[],
    last: boolean,
    activeAncestors: boolean[] = [],
    activeTrunk = false,
    onPath = false,
    chapter = false,
    nodeId?: string,
    activeAfter = false
  ) => {
    const height = chapter ? 80 : 48;
    const center = height / 2;
    return (
      <span className={styles.guides} aria-hidden>
        {ancestors.map((continues, level) =>
          continues ? (
            <svg
              key={level}
              className={styles.ancestorGuide}
              data-active={activeAncestors[level] || undefined}
              viewBox={`0 0 1 ${height}`}
              preserveAspectRatio="none"
              style={{
                insetInlineStart: `calc(${level - depth} * var(--tree-indent) + var(--tree-row-inset) + var(--tree-toggle-size) / 2)`,
              }}
            >
              <path
                className={styles.guideStroke}
                d={`M 0 0 V ${height}`}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : null
        )}
        {depth > 0 ? (
          <svg
            className={styles.branchGuide}
            data-interactive={Boolean(nodeId) || undefined}
            viewBox={`0 0 12 ${height}`}
            preserveAspectRatio="none"
          >
            {!activeTrunk || (onPath && !activeAfter && !last) ? (
              <path
                className={styles.guideStroke}
                d={`M 0 ${activeTrunk && onPath ? center - 8 : 0} V ${last ? center - 8 : height}`}
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            <path
              className={styles.guideStroke}
              d={`M 0 ${center - 8} Q 0 ${center} 8 ${center} H 12`}
              data-active={onPath || undefined}
              vectorEffect="non-scaling-stroke"
            />
            {activeTrunk ? (
              <path
                className={styles.guideStroke}
                d={`M 0 0 V ${onPath && !activeAfter ? center - 8 : height}`}
                data-active
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            {nodeId ? (
              <path
                className={styles.guideHitArea}
                d={`M 0 0 V ${last ? center - 8 : height} M 0 ${center - 8} Q 0 ${center} 8 ${center} H 12`}
                vectorEffect="non-scaling-stroke"
                onClick={(event) => {
                  event.stopPropagation();
                  selectNode(nodeId);
                }}
              />
            ) : null}
          </svg>
        ) : null}
      </span>
    );
  };

  const renderNode = (
    node: CourseOutlineNode,
    depth = 0,
    ancestors: boolean[] = [],
    last = false,
    activeAncestors: boolean[] = [],
    activeTrunk = false,
    activeAfter = false
  ): React.ReactElement => {
    const resource = node.nodeType === 'RESOURCE';
    const completed = resource && node.read;
    const children = resource ? [] : node.children;
    const page = resourcePageStateMap.get(node.nodeId);
    const isExpanded = !resource && displayedExpandedKeys.has(node.nodeId);
    const loadingFirstPage = !resource && page?.loading && !page.loaded && !page.retrying;
    const showChapterSpinner = isExpanded && loadingFirstPage;
    const hasPageRow =
      !resource &&
      Boolean((page?.loading && !loadingFirstPage) || page?.failed || page?.nextCursor);
    const hasEmptyRow = !resource && page?.loaded && children.length === 0;
    const childAncestors = depth > 0 ? [...ancestors, !last] : [];
    const onPath = selectedPath.has(node.nodeId);
    const selectedChildIndex = children.findLastIndex((child) => selectedPath.has(child.nodeId));
    const childActiveAncestors = depth > 0 ? [...activeAncestors, activeAfter] : [];
    const Row = resource ? 'div' : Button;
    return (
      <TreeItem
        key={node.nodeId}
        id={node.nodeId}
        textValue={node.title}
        hasChildItems={!resource}
        data-outline-nested={depth > 0 || undefined}
        data-outline-path={onPath || undefined}
        onHoverStart={() => setHoveredId(node.nodeId)}
        onHoverEnd={() =>
          setHoveredId((current) => (current === node.nodeId ? undefined : current))
        }
        className={resource ? styles.resource : styles.chapter}
      >
        <TreeItemContent>
          {({ hasChildItems }) => (
            <>
              {renderGuides(
                depth,
                ancestors,
                last,
                activeAncestors,
                activeTrunk,
                onPath,
                !resource,
                node.nodeId,
                activeAfter
              )}
              <Row
                slot={resource ? undefined : 'chevron'}
                className={styles.row}
                aria-label={
                  resource
                    ? undefined
                    : t(isExpanded ? 'outlineView.collapseNode' : 'outlineView.expandNode', {
                        title: node.title,
                      })
                }
                aria-expanded={resource ? undefined : isExpanded}
              >
                {isExpanded && (children.length > 0 || hasPageRow || hasEmptyRow) ? (
                  <svg
                    className={styles.childGuide}
                    viewBox="0 0 1 1"
                    preserveAspectRatio="none"
                    aria-hidden
                  >
                    <path
                      className={styles.guideStroke}
                      d="M 0 0 V 1"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                ) : null}
                {hasChildItems ? (
                  <span className={styles.toggle} aria-hidden={!showChapterSpinner}>
                    <svg className={styles.toggleRing} viewBox="0 0 22 22" aria-hidden>
                      <circle
                        className={styles.guideStroke}
                        cx="11"
                        cy="11"
                        r="10.4"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                    {showChapterSpinner ? (
                      <Spin size="small" />
                    ) : isExpanded ? (
                      <ChevronDown size={14} />
                    ) : (
                      <ChevronRight size={14} />
                    )}
                  </span>
                ) : (
                  <span className={styles.toggleSpacer} />
                )}
                <span className={styles.icon} aria-hidden>
                  {resource ? <FileText size={14} /> : <BookOpen size={16} />}
                </span>
                <strong className={styles.title}>{node.title}</strong>
                {resource ? (
                  <span
                    className={`${styles.status} ${completed ? styles.completed : ''}`}
                    aria-label={t(completed ? 'outline.read' : 'outline.unread')}
                    title={t(completed ? 'outline.read' : 'outline.unread')}
                  >
                    {completed ? (
                      <Check size={15} strokeWidth={3} aria-hidden />
                    ) : (
                      <Circle size={12} aria-hidden />
                    )}
                  </span>
                ) : null}
              </Row>
            </>
          )}
        </TreeItemContent>
        {children.map((child, index) =>
          renderNode(
            child,
            depth + 1,
            childAncestors,
            index === children.length - 1 && !hasPageRow,
            childActiveAncestors,
            selectedChildIndex >= index,
            selectedChildIndex > index
          )
        )}
        {hasPageRow && page ? (
          <TreeItem
            key="pagination"
            id={'course-outline-page:' + node.nodeId}
            textValue={t('outlineView.page')}
            className={styles.page}
          >
            <TreeItemContent>
              {renderGuides(depth + 1, childAncestors, true, childActiveAncestors)}
              <AppButton
                variant="ghost"
                size="sm"
                isDisabled={page.loading}
                onPress={() => (page.loaded ? onLoadMore(node.nodeId) : onExpand(node.nodeId))}
              >
                {page.loading ? <Spin size="small" /> : null}
                {page.loading
                  ? t('outlineView.loadingPage')
                  : page.failed
                    ? t('outlineView.retryPage')
                    : t('outlineView.moreNotes')}
              </AppButton>
            </TreeItemContent>
          </TreeItem>
        ) : hasEmptyRow ? (
          <TreeItem
            key="empty-chapter"
            id={'course-outline-empty:' + node.nodeId}
            textValue={t('outlineView.emptyChapter')}
            className={styles.page}
          >
            <TreeItemContent>
              {renderGuides(depth + 1, childAncestors, true, childActiveAncestors)}
              <span className={styles.empty}>{t('outlineView.emptyChapter')}</span>
            </TreeItemContent>
          </TreeItem>
        ) : null}
      </TreeItem>
    );
  };

  return (
    <section className={styles.panel} aria-label={t('outlineView.directoryTitle')}>
      <label className={styles.search}>
        <Search size={16} aria-hidden />
        <input
          type="search"
          aria-label={t('outlineView.search')}
          placeholder={t('outlineView.search')}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </label>
      {stateContent}
      <Tree
        aria-label={t('outlineView.tree')}
        className={styles.tree}
        selectionMode="single"
        selectionBehavior="replace"
        selectedKeys={new Set(selectedId ? [selectedId] : [])}
        expandedKeys={displayedExpandedKeys}
        onExpandedChange={(keys) => {
          for (const key of keys) if (!displayedExpandedKeys.has(key)) onExpand(String(key));
          if (normalizedQuery) setSearchExpansion({ query: normalizedQuery, keys });
          else setExpansion({ keys, chapterId: selectedChapterId });
        }}
        onSelectionChange={(keys) => {
          if (keys === 'all') return;
          const key = [...keys][0];
          if (key !== undefined && findOutlineNode(allNodes, String(key))) {
            selectNode(String(key));
          }
        }}
        renderEmptyState={() =>
          normalizedQuery ? <p className={styles.empty}>{t('outlineView.noMatches')}</p> : null
        }
      >
        {nodes.map((node, index) => renderNode(node, 0, [], index === nodes.length - 1))}
      </Tree>
    </section>
  );
}
export default CourseOutlinePanel;
