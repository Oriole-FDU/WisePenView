import { ArrowLeft } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate, useParams } from 'react-router-dom';

import { AppButton } from '@/components/base/Button';
import { ResultState, Spin } from '@/components/base/Feedback';
import { useCourseService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { CourseProvider } from '@/layouts/Course/_context';
import { authSessionCoordinator } from '@/utils/auth/authSessionCoordinator';
import { parseErrorMessage } from '@/utils/error';
import { APP_ROUTE_PATH } from '@/utils/navigation/appRoute';

import CourseTourScope from './_parts/CourseTourScope';
import styles from './style.module.scss';

function CourseRoute() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const session = useSyncExternalStore(
    authSessionCoordinator.subscribe,
    authSessionCoordinator.getSessionVersion
  );
  const { t } = useTranslation('course');
  const courseService = useCourseService();
  const navigate = useNavigate();
  const scope = `${session}:${courseId}`;
  const { data, loading, error, refresh } = useApi(
    async () => ({
      scope,
      course: await courseService.getCourseDetail(courseId),
    }),
    {
      ready: Boolean(courseId),
      refreshDeps: [scope],
    }
  );

  if (loading || (data && data.scope !== scope)) {
    return (
      <div className={styles.routeState}>
        <Spin size="large" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={styles.routeState}>
        <ResultState
          status="error"
          title={t('common.loadFailed')}
          subTitle={error ? parseErrorMessage(error) : t('common.notFound')}
          extra={
            <div className={styles.resultActions}>
              <AppButton variant="ghost" onPress={() => void navigate(APP_ROUTE_PATH.COURSES)}>
                <ArrowLeft size={16} aria-hidden />
                {t('common.backToCourseGroups')}
              </AppButton>
              <AppButton variant="primary" onPress={refresh}>
                {t('common.retry')}
              </AppButton>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <CourseProvider key={scope} value={{ course: data.course, refreshCourse: refresh }}>
      <CourseTourScope />
      <Outlet />
    </CourseProvider>
  );
}

export default CourseRoute;
