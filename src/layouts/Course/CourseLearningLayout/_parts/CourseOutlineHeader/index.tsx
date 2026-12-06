import { ArrowLeft, Bot, ListTree, MessagesSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import AppIconButton from '@/components/base/Button/AppIconButton';

import type { CourseOutlineHeaderProps } from './index.type';
import styles from './style.module.scss';

function CourseOutlineHeader({
  courseTitle,
  activeTab,
  onPanelChange,
  resourceAvailable,
  returnHref,
  onReturn,
}: CourseOutlineHeaderProps) {
  const { t } = useTranslation('course');
  return (
    <header className={styles.header}>
      <Link
        className={styles.back}
        to={returnHref}
        onClick={(event) => {
          event.preventDefault();
          onReturn();
        }}
      >
        <ArrowLeft size={16} aria-hidden />
        {t('outlineView.back')}
      </Link>
      <span className={styles.title}>{courseTitle}</span>
      <div className={styles.actions} aria-label={t('outlineView.panels')}>
        <AppIconButton
          icon={<ListTree size={20} aria-hidden />}
          label={t('outlineView.catalogue')}
          isActive={activeTab === 'outline'}
          onPress={() => onPanelChange('outline')}
        />
        <AppIconButton
          icon={<MessagesSquare size={20} aria-hidden />}
          label={t('outlineView.comments')}
          isDisabled={!resourceAvailable}
          isActive={activeTab === 'comments'}
          onPress={() => onPanelChange('comments')}
        />
        <AppIconButton
          icon={<Bot size={20} aria-hidden />}
          label={t('outlineView.chat')}
          isDisabled={!resourceAvailable}
          isActive={activeTab === 'chat'}
          onPress={() => onPanelChange('chat')}
        />
      </div>
    </header>
  );
}

export default CourseOutlineHeader;
