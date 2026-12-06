import { useMount, useUnmount } from 'ahooks';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import ResourceInteractionPanel from '@/components/business/Resource/ResourceInteractionPanel';
import { WorkspacePanelHeader } from '@/components/business/WorkspacePanel';
import { COURSE_ROLE } from '@/domains/Course';
import { clearFrontendStates, FRONTEND_STATE_SOURCE, setFrontendStates } from '@/frontendState';
import {
  ResourceChatBindingProvider,
  resourceChatContextActions,
  ResourceChatPanel,
} from '@/layouts/Resource/_context/chatBinding';
import { buildResourceOpenState } from '@/layouts/Resource/_context/chatBinding/resourceChatModel';
import { ResourceEditorProvider, useResourceEditor } from '@/layouts/Resource/_context/editor';
import { useResourceChatContextStore } from '@/layouts/Resource/_store/useResourceChatContextStore';
import {
  useWorkspaceRightPanel,
  WORKSPACE_PANEL_SLOT_WIDTH_BOUNDS,
  WorkspacePanelPortal,
  type WorkspacePanelSlot,
  WorkspaceRightPanelLayout,
} from '@/layouts/WorkspaceRightPanelLayout';
import { reportError } from '@/utils/error';
import { buildCoursePath } from '@/utils/navigation/appRoute';

import { useCourseContext } from '../_context';
import CourseResourceHost from '../CourseResourceHost';
import type { CourseOutlineTab } from './_common/outlinePanel.type';
import { useCourseLearningNavigationController } from './_hooks/useCourseLearningNavigationController';
import CourseOutlineHeader from './_parts/CourseOutlineHeader';
import CourseOutlineOverview from './_parts/CourseOutlineOverview';
import CourseOutlinePanel from './_parts/CourseOutlinePanel';
import CourseOutlineSidebar from './_parts/CourseOutlineSidebar';
import CourseOutlineState from './_parts/CourseOutlineState';
import styles from './style.module.scss';

function CourseLearningLayoutContent() {
  const { t } = useTranslation('course');
  const panelSlots: readonly WorkspacePanelSlot[] = [
    {
      id: 'interact',
      ariaLabel: t('outlineView.sidebar'),
      ...WORKSPACE_PANEL_SLOT_WIDTH_BOUNDS.interact,
    },
  ];

  const { course } = useCourseContext();
  const navigation = useCourseLearningNavigationController(course);
  const { activePanelId, panelWidths, openPanel, closePanel, setPanelWidth } =
    useWorkspaceRightPanel();
  const { requestExit, snapshot: editorSnapshot } = useResourceEditor();
  const resourceChatContext = useResourceChatContextStore((state) => state.context);
  const [tab, setTab] = useState<CourseOutlineTab>('outline');
  const [editingOutline, setEditingOutline] = useState(false);
  const selectedNode = navigation.selectedNode;
  const resource = selectedNode?.nodeType === 'RESOURCE' ? selectedNode : undefined;
  const chapter = selectedNode?.nodeType !== 'RESOURCE' ? selectedNode : undefined;
  const chapterPage = chapter && navigation.resourcePageStateMap.get(chapter.nodeId);
  const isTeacher = course.myRole === COURSE_ROLE.TEACHER;
  const canEditOutline =
    isTeacher && navigation.status === 'ready' && !navigation.loading && !navigation.error;
  const currentSnapshot =
    editorSnapshot?.openedResource.resourceId === resource?.resourceId ? editorSnapshot : undefined;
  const resourceAvailable = Boolean(resource && currentSnapshot && !currentSnapshot.error);
  const sidebarOpen = activePanelId === 'interact' || activePanelId === 'chat';
  const visibleTab = resource ? (activePanelId === 'chat' ? 'chat' : tab) : 'outline';
  const openedResource = currentSnapshot?.openedResource ?? resource;
  const resourceId = openedResource?.resourceId;
  const resourceType = openedResource?.resourceType;
  const viewer = openedResource?.viewer;
  useMount(() => openPanel('interact'));
  useUnmount(() => {
    closePanel();
    clearFrontendStates({ source: FRONTEND_STATE_SOURCE.SELECTION });
  });

  /**
   * @wisepen-manual-effect
   * 执行时机：原编辑器打开资源变化时，同步课程 Chat 的资源上下文。
   * 不可替代原因：面板跨资源保持挂载，沿用原学习页的前端状态契约。
   * cleanup：按写入版本清理，避免旧资源卸载清除新资源。
   */
  useEffect(() => {
    if (!resourceId || !resourceType) {
      clearFrontendStates({ source: FRONTEND_STATE_SOURCE.RESOURCE });
      return;
    }
    const revision = setFrontendStates({
      source: FRONTEND_STATE_SOURCE.RESOURCE,
      resourceId,
      entries: [buildResourceOpenState({ resourceId, resourceType, viewer })],
    });
    return () => clearFrontendStates({ source: FRONTEND_STATE_SOURCE.RESOURCE, revision });
  }, [resourceId, resourceType, viewer]);

  const changeResource = (action: () => unknown | Promise<unknown>) => {
    void requestExit('switch-resource')
      .then((allowed) => {
        if (allowed) return action();
      })
      .catch(reportError);
  };
  const refresh = () => {
    void navigation.refresh().catch(() => undefined);
  };
  const retryOutlineState = () => {
    const chapterId = navigation.selectedChapterId;
    if (chapterId && navigation.resourcePageStateMap.get(chapterId)?.failed) {
      navigation.loadMoreOutlineResources(chapterId);
    } else if (navigation.linkError) {
      navigation.retryLink();
    } else {
      refresh();
    }
  };
  const state = (
    <CourseOutlineState
      loading={navigation.loading || Boolean(navigation.linkLoading)}
      error={navigation.error}
      linkFailed={Boolean(navigation.linkError)}
      status={navigation.status}
      hasChapters={navigation.outlineNodes.length > 0}
      hasSelection={Boolean(selectedNode)}
      onRetry={retryOutlineState}
    />
  );

  return (
    <div className={styles.root}>
      <WorkspaceRightPanelLayout
        activePanelId={sidebarOpen ? 'interact' : null}
        panelSlots={panelSlots}
        panelWidths={panelWidths}
        mainMinWidth={480}
        panelGroupId="course-learning-right-panel"
        resizeLabel={t('outlineView.resize')}
        onPanelResize={setPanelWidth}
        main={
          <>
            <main className={styles.main}>
              <CourseOutlineHeader
                courseTitle={course.name}
                activeTab={sidebarOpen ? visibleTab : undefined}
                resourceAvailable={resourceAvailable}
                returnHref={buildCoursePath(course.courseId, 'home')}
                onReturn={() => changeResource(navigation.openCourseHome)}
                onPanelChange={(next) => {
                  if (sidebarOpen && visibleTab === next) closePanel();
                  else {
                    setTab(next);
                    openPanel('interact');
                  }
                }}
              />
              {resource ? (
                <div className={styles.resourceNavigation}>
                  {navigation.nextResource.failed ? (
                    <span role="status">{t('outline.nextResourceFailed')}</span>
                  ) : null}
                  {navigation.nextResource.atEnd ? (
                    <span role="status">{t('outline.noNextResource')}</span>
                  ) : null}
                  <AppButton
                    variant="secondary"
                    size="sm"
                    isDisabled={navigation.nextResource.atEnd}
                    isPending={navigation.nextResource.loading}
                    onPress={() => changeResource(navigation.nextResource.run)}
                  >
                    {t(
                      navigation.nextResource.failed
                        ? 'outline.retryNextResource'
                        : 'outline.nextResource'
                    )}
                  </AppButton>
                </div>
              ) : null}
              <div className={styles.stageRow}>
                {resource ? (
                  <CourseResourceHost
                    key={resource.nodeId}
                    courseId={course.courseId}
                    target={{
                      resourceId: resource.resourceId,
                      resourceType: resource.resourceType,
                      resourceName: resource.title,
                      viewer: resource.viewer,
                    }}
                    fallbackHeader={null}
                    onTargetChange={(target) => {
                      const { resourceId } = target;
                      if (resourceId) changeResource(() => navigation.openResource(resourceId));
                    }}
                    onClose={() => changeResource(navigation.openCourseHome)}
                    renderContent={(content, presentation) => {
                      const info =
                        presentation.document?.resourceInfo ?? presentation.sidePanel?.resource;
                      return (
                        <>
                          {content}
                          <WorkspacePanelPortal panelId="interact">
                            <aside
                              className={styles.sidebar}
                              hidden={visibleTab !== 'comments'}
                              aria-label={t('outlineView.comments')}
                            >
                              {info?.resourceId === resource.resourceId ? (
                                <ResourceInteractionPanel
                                  resource={info}
                                  onResourceChanged={
                                    presentation.document?.onResourceChanged ??
                                    presentation.sidePanel?.onResourceChanged
                                  }
                                  onClose={closePanel}
                                />
                              ) : (
                                <>
                                  <WorkspacePanelHeader
                                    title={t('outlineView.comments')}
                                    closeLabel={t('outlineView.close')}
                                    onClose={closePanel}
                                  />
                                  <p className={styles.loading}>
                                    {currentSnapshot?.error
                                      ? t('outlineView.commentsFailed')
                                      : t('outlineView.resourceLoading')}
                                  </p>
                                </>
                              )}
                            </aside>
                          </WorkspacePanelPortal>
                        </>
                      );
                    }}
                  />
                ) : chapter && chapter.nodeId === navigation.selectedChapterId ? (
                  <CourseOutlineOverview
                    key={chapter.nodeId}
                    courseId={course.courseId}
                    node={chapter}
                    resources={navigation.selectedResources}
                    editable={canEditOutline && editingOutline}
                    onOpenResource={(id) => changeResource(() => navigation.openOutlineNode(id))}
                    onSaved={refresh}
                    resourceTotal={chapterPage?.loaded ? chapterPage.total : undefined}
                    loadingResources={Boolean(chapterPage?.loading)}
                    canLoadMore={Boolean(chapterPage?.nextCursor || chapterPage?.failed)}
                    resourcesFailed={Boolean(chapterPage?.failed)}
                    onLoadMore={() => navigation.loadMoreOutlineResources(chapter.nodeId)}
                  />
                ) : (
                  state
                )}
              </div>
            </main>
            <WorkspacePanelPortal panelId="interact">
              <aside
                className={styles.sidebar}
                hidden={visibleTab === 'comments'}
                aria-label={t('outlineView.sidebar')}
              >
                {visibleTab === 'outline' ? (
                  <WorkspacePanelHeader
                    title={t('outlineView.catalogue')}
                    closeLabel={t('outlineView.close')}
                    onClose={closePanel}
                    actions={
                      canEditOutline || editingOutline ? (
                        <AppButton
                          variant="ghost"
                          size="sm"
                          onPress={() => setEditingOutline((current) => !current)}
                        >
                          {t(
                            editingOutline ? 'outlineView.viewOutline' : 'outlineView.editOutline'
                          )}
                        </AppButton>
                      ) : undefined
                    }
                  />
                ) : null}
                <div className={styles.sidebarBody}>
                  <div
                    className={styles.panelContent}
                    hidden={visibleTab !== 'chat'}
                    inert={visibleTab !== 'chat'}
                  >
                    <ResourceChatPanel
                      target={
                        resource
                          ? {
                              resourceId: resource.resourceId,
                              resourceType: resource.resourceType,
                              viewer: resource.viewer,
                            }
                          : undefined
                      }
                      context={resourceChatContext}
                      clearContext={resourceChatContextActions.clearContext}
                      showCollapseButton
                      onCollapsePanel={closePanel}
                    />
                  </div>
                  <div
                    className={[styles.panelContent, styles.outlineContent].join(' ')}
                    hidden={visibleTab !== 'outline' || editingOutline}
                    inert={visibleTab !== 'outline' || editingOutline}
                  >
                    <CourseOutlinePanel
                      nodes={navigation.visibleNodes}
                      allNodes={navigation.outlineNodes}
                      query={navigation.searchQuery}
                      onQueryChange={navigation.setSearchQuery}
                      selectedId={selectedNode?.nodeId}
                      selectedChapterId={navigation.selectedChapterId}
                      resourcePageStateMap={navigation.resourcePageStateMap}
                      stateContent={
                        navigation.outlineNodes.length === 0 ? (
                          state
                        ) : navigation.error ? (
                          <div role="alert">
                            {t('outlineView.refreshFailed')}
                            <AppButton variant="ghost" onPress={refresh}>
                              {t('common.retry')}
                            </AppButton>
                          </div>
                        ) : undefined
                      }
                      onSelect={(id) => changeResource(() => navigation.openOutlineNode(id))}
                      onExpand={navigation.expandOutlineNode}
                      onLoadMore={navigation.loadMoreOutlineResources}
                    />
                  </div>
                  {isTeacher ? (
                    <div
                      className={styles.panelContent}
                      hidden={visibleTab !== 'outline' || !editingOutline}
                      inert={visibleTab !== 'outline' || !editingOutline}
                    >
                      <CourseOutlineSidebar
                        courseId={course.courseId}
                        courseName={course.name}
                        editable={canEditOutline && editingOutline}
                        nodes={navigation.visibleNodes}
                        allNodes={navigation.outlineNodes}
                        selectedNodeId={selectedNode?.nodeId}
                        selectedChapterId={navigation.selectedChapterId}
                        searchQuery={navigation.searchQuery}
                        status={navigation.status}
                        loading={navigation.loading}
                        error={navigation.error}
                        resourcePageStateMap={navigation.resourcePageStateMap}
                        onSearchQueryChange={navigation.setSearchQuery}
                        onSelectNode={(id) => changeResource(() => navigation.openOutlineNode(id))}
                        onExpandNode={navigation.expandOutlineNode}
                        onLoadMoreResources={navigation.loadMoreOutlineResources}
                        onRefresh={navigation.refresh}
                        onRetry={refresh}
                      />
                    </div>
                  ) : null}
                </div>
              </aside>
            </WorkspacePanelPortal>
          </>
        }
      />
    </div>
  );
}

export default function CourseLearningLayout() {
  const { course } = useCourseContext();
  return (
    <ResourceEditorProvider key={course.courseId + ':' + (course.outlineRootTagId ?? '')}>
      <ResourceChatBindingProvider>
        <CourseLearningLayoutContent />
      </ResourceChatBindingProvider>
    </ResourceEditorProvider>
  );
}
