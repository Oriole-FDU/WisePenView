import { useMount, useUnmount } from 'ahooks';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import AppIconButton from '@/components/base/Button/AppIconButton';
import { Spin } from '@/components/base/Feedback';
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
import ResourceLayoutHeader from '@/layouts/Resource/ResourceLayout/ResourceLayoutHeader';
import {
  createWorkspacePanelSlots,
  useWorkspaceRightPanel,
  WorkspacePanelPortal,
  WorkspaceRightPanelLayout,
} from '@/layouts/WorkspaceRightPanelLayout';

import { useCourseContext } from '../_context';
import CourseResourceHost from '../CourseResourceHost';
import styles from './_common/style.module.scss';
import { useCourseLearningNavigationController } from './_hooks/useCourseLearningNavigationController';
import CourseOutlineOverview from './_parts/CourseOutlineOverview';
import CourseOutlineSidebar from './_parts/CourseOutlineSidebar';
import CourseResourceIcon from './_parts/CourseResourceIcon';

const COURSE_LEARNING_MAIN_MIN_WIDTH = 700;

function CourseLearningLayoutContent() {
  const { t } = useTranslation('course');
  const { t: tResource } = useTranslation('resource');
  const { course } = useCourseContext();
  const navigation = useCourseLearningNavigationController(course);
  const { activePanelId, panelWidths, closePanel, togglePanel, setPanelWidth } =
    useWorkspaceRightPanel();
  // 课程学习页进入时收起右侧对话面板，宽度偏好仍由统一右栏 store 持久化。
  useMount(closePanel);
  useUnmount(closePanel);
  const resourceChatContext = useResourceChatContextStore((state) => state.context);
  const selectedNode = navigation.selectedNode;
  const openResource = selectedNode?.nodeType === 'RESOURCE' ? selectedNode : undefined;
  const { requestExit, snapshot: editorSnapshot } = useResourceEditor();
  const editable =
    course.myRole === COURSE_ROLE.TEACHER &&
    navigation.status === 'ready' &&
    !navigation.loading &&
    !navigation.error;
  const selectedPage = selectedNode && navigation.resourcePageStateMap.get(selectedNode.nodeId);
  const retryOutline = () => void navigation.refresh().catch(() => undefined);
  const openedResource = editorSnapshot?.openedResource ?? openResource;
  const openResourceId = openedResource?.resourceId;
  const openResourceType = openedResource?.resourceType;
  const openResourceViewer = openedResource?.viewer;
  /**
   * @wisepen-manual-effect
   * 执行时机：课程当前资源变化时同步聊天请求中的打开资源。
   * 不可替代原因：课程聊天面板可折叠，资源身份由课程布局持有。
   * cleanup：按写入版本清理旧资源。
   */
  useEffect(() => {
    if (!openResourceId || !openResourceType) {
      clearFrontendStates({ source: FRONTEND_STATE_SOURCE.RESOURCE });
      return;
    }
    const revision = setFrontendStates({
      source: FRONTEND_STATE_SOURCE.RESOURCE,
      resourceId: openResourceId,
      entries: [
        buildResourceOpenState({
          resourceId: openResourceId,
          resourceType: openResourceType,
          viewer: openResourceViewer,
        }),
      ],
    });
    return () => clearFrontendStates({ source: FRONTEND_STATE_SOURCE.RESOURCE, revision });
  }, [openResourceId, openResourceType, openResourceViewer]);
  useUnmount(() => clearFrontendStates({ source: FRONTEND_STATE_SOURCE.SELECTION }));
  /**
   * @wisepen-manual-effect
   * 执行时机：课程离开可承载资源面板的节点时。
   * 不可替代原因：大纲首页没有资源编辑器上报可用性，需要课程工作区主动清理槽位。
   * cleanup：没有订阅或延迟任务，无需清理。
   */
  useEffect(() => {
    if (activePanelId !== 'chat' && selectedNode?.nodeType !== 'RESOURCE') {
      closePanel();
    }
  }, [activePanelId, closePanel, selectedNode]);

  const workspaceHeader = (
    <ResourceLayoutHeader
      inlineTitle={
        <span className={styles.workspaceTitle}>
          {selectedNode ? <CourseResourceIcon node={selectedNode} size={18} /> : null}
          <span>{selectedNode?.title ?? course.name}</span>
        </span>
      }
      extra={
        <AppIconButton
          icon={
            activePanelId !== 'chat' ? (
              <PanelRightOpen size={18} aria-hidden />
            ) : (
              <PanelRightClose size={18} aria-hidden />
            )
          }
          label={activePanelId !== 'chat' ? t('learning.openChat') : t('learning.closeChat')}
          isActive={activePanelId === 'chat'}
          onPress={() => togglePanel('chat')}
        />
      }
    />
  );

  const studyArea = (
    <section className={styles.studyShell}>
      <CourseOutlineSidebar
        courseId={course.courseId}
        courseName={course.name}
        editable={editable}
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
        onSelectNode={(nodeId) => void navigation.openOutlineNode(nodeId)}
        onOpenCourseHome={() => void navigation.openCourseHome()}
        onExpandNode={navigation.expandOutlineNode}
        onLoadMoreResources={navigation.loadMoreOutlineResources}
        onRefresh={navigation.refresh}
        onRetry={retryOutline}
      />

      <div className={styles.studyWorkspace}>
        {selectedNode?.nodeType === 'RESOURCE' ? null : workspaceHeader}
        {openResource ? (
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
              onPress={() => {
                void requestExit('switch-resource').then((allowed) => {
                  if (allowed) navigation.nextResource.run();
                });
              }}
            >
              {t(
                navigation.nextResource.failed
                  ? 'outline.retryNextResource'
                  : 'outline.nextResource'
              )}
            </AppButton>
          </div>
        ) : null}
        <main className={styles.studyMain}>
          {selectedNode ? (
            selectedNode.nodeType === 'RESOURCE' ? (
              <CourseResourceHost
                key={selectedNode.nodeId}
                courseId={course.courseId}
                target={{
                  resourceId: selectedNode.resourceId,
                  resourceType: selectedNode.resourceType,
                  resourceName: selectedNode.title,
                  viewer: selectedNode.viewer,
                }}
                fallbackHeader={workspaceHeader}
                onTargetChange={(target) => {
                  if (target.resourceId) navigation.openResource(target.resourceId);
                }}
                onClose={() => void navigation.openCourseHome()}
              />
            ) : (
              <CourseOutlineOverview
                key={selectedNode.nodeId}
                courseId={course.courseId}
                node={selectedNode}
                resources={navigation.selectedResources}
                editable={editable}
                onOpenResource={(nodeId) => void navigation.openOutlineNode(nodeId)}
                onSaved={retryOutline}
                resourceTotal={selectedPage?.loaded ? selectedPage.total : undefined}
                loadingResources={Boolean(selectedPage?.loading)}
                canLoadMore={Boolean(selectedPage?.nextCursor || selectedPage?.failed)}
                resourcesFailed={Boolean(selectedPage?.failed)}
                onLoadMore={() => navigation.loadMoreOutlineResources(selectedNode.nodeId)}
              />
            )
          ) : (
            <div className={styles.emptyMain}>
              {navigation.loading || navigation.linkLoading ? <Spin /> : null}
              {navigation.linkError ? (
                <AppButton variant="secondary" onPress={navigation.retryLink}>
                  {t('outline.retryResources')}
                </AppButton>
              ) : null}
              {!navigation.loading && !navigation.linkLoading && !navigation.linkError
                ? navigation.error
                  ? t('common.loadFailed')
                  : navigation.status === 'unconfigured'
                    ? t('outline.unconfigured')
                    : navigation.status === 'missing'
                      ? t('outline.missingRoot')
                      : navigation.selectedChapterId
                        ? t('outline.resourceUnavailable')
                        : t('outline.noChapters')
                : null}
            </div>
          )}
        </main>
      </div>
    </section>
  );
  const panelSlots = createWorkspacePanelSlots({
    chat: t('learning.chat'),
    inlineComment: tResource('sidePanel.annotation'),
    interact: tResource('sidePanel.interaction'),
  });

  return (
    <ResourceChatBindingProvider>
      <WorkspaceRightPanelLayout
        mainMinWidth={COURSE_LEARNING_MAIN_MIN_WIDTH}
        panelGroupId="course-learning-right-panel"
        panelSlots={panelSlots}
        activePanelId={activePanelId}
        panelWidths={panelWidths}
        resizeLabel={t('learning.resizeChat')}
        onPanelResize={setPanelWidth}
        main={
          <>
            <WorkspacePanelPortal panelId="chat">
              <ResourceChatPanel
                target={
                  selectedNode?.nodeType === 'RESOURCE'
                    ? {
                        resourceId: selectedNode.resourceId,
                        resourceType: selectedNode.resourceType,
                        viewer: selectedNode.viewer,
                      }
                    : undefined
                }
                showCollapseButton
                onCollapsePanel={closePanel}
                context={resourceChatContext}
                clearContext={resourceChatContextActions.clearContext}
              />
            </WorkspacePanelPortal>
            {studyArea}
          </>
        }
      />
    </ResourceChatBindingProvider>
  );
}

export default function CourseLearningLayout() {
  const { course } = useCourseContext();
  return (
    <ResourceEditorProvider key={`${course.courseId}:${course.outlineRootTagId ?? ''}`}>
      <CourseLearningLayoutContent />
    </ResourceEditorProvider>
  );
}
