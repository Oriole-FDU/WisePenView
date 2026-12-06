import { Meter, ProgressBar } from '@heroui/react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';

import { AppButton } from '@/components/base/Button';
import { Spin } from '@/components/base/Feedback';
import { GuideAnchor } from '@/components/base/Guide';
import { GUIDE_TOOL_ID } from '@/constants/tour';
import { useCourseService } from '@/domains';
import { COURSE_ROLE } from '@/domains/Course';
import { useApi } from '@/hooks/useApi';
import { useCourseContext } from '@/layouts/Course/_context';
import { parseErrorMessage } from '@/utils/error';
import { buildCourseLearningPath } from '@/utils/navigation/appRoute';
import { buildChatSessionLocation, getChatSessionId } from '@/utils/navigation/chatRoute';

import styles from './style.module.scss';

function CourseHomeTab() {
  const { t } = useTranslation('course');
  const { course } = useCourseContext();
  const courseService = useCourseService();
  const navigate = useNavigate();
  const location = useLocation();
  const canEditOutline = course.myRole === COURSE_ROLE.TEACHER;
  const { data, loading, error, refresh } = useApi(() => courseService.getCourseHome(course));

  return (
    <div className={styles.homeLayout}>
      <div className={styles.leftScroll}>
        <section className={styles.homeSection}>
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}>
              <BookOpen size={18} aria-hidden />
            </span>
            <div>
              <h2>{t('home.learning')}</h2>
              {data ? (
                <p>
                  {t('home.readProgress', {
                    read: data.progress.readResourceCount,
                    total: data.progress.totalResourceCount,
                  })}
                </p>
              ) : null}
            </div>
          </div>
          <GuideAnchor id={GUIDE_TOOL_ID.courseEnterLearning}>
            <AppButton
              variant="primary"
              onPress={() =>
                void navigate(
                  buildChatSessionLocation(
                    { pathname: buildCourseLearningPath(course.courseId) },
                    getChatSessionId(location)
                  )
                )
              }
            >
              {canEditOutline ? t('home.enterEditing') : t('home.enterLearning')}
              <ArrowRight size={16} aria-hidden />
            </AppButton>
          </GuideAnchor>
        </section>
      </div>

      <aside className={styles.progressAside}>
        {loading ? <Spin /> : null}
        {error ? (
          <div className={styles.state}>
            <span>{parseErrorMessage(error)}</span>
            <AppButton variant="secondary" onPress={refresh}>
              {t('common.retry')}
            </AppButton>
          </div>
        ) : null}
        {data ? (
          <div className={styles.progressMetrics}>
            <h2>{t('home.courseProgress')}</h2>
            <div className={styles.metric}>
              <Meter
                aria-label={t('home.courseProgress')}
                value={data.progress.percent}
                valueLabel={`${data.progress.percent}%`}
                className={styles.progressMeter}
              >
                <Meter.Output className={styles.metricValue} />
              </Meter>
              <ProgressBar
                aria-label={t('home.courseProgress')}
                value={data.progress.percent}
                className={styles.progressBar}
              >
                <ProgressBar.Track className={styles.progressTrack}>
                  <ProgressBar.Fill />
                </ProgressBar.Track>
              </ProgressBar>
            </div>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>{t('home.completedContent')}</span>
              <div className={styles.metricValue}>
                {data.progress.readResourceCount}{' '}
                <small>/ {data.progress.totalResourceCount}</small>
              </div>
            </div>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>{t('home.pendingAssignments')}</span>
              <div className={styles.metricValue}>{data.pendingAssignments.length}</div>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

export default CourseHomeTab;
