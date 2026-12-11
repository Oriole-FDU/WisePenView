import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import AppIconButton from '@/components/base/Button/AppIconButton';

import type { ComposerShortcutProps } from './index.type';
import styles from './style.module.scss';

function ComposerShortcut({ id, kind, onActivate, onDismiss }: ComposerShortcutProps) {
  const { t } = useTranslation('chat');
  if (!kind) return null;
  return (
    <div className={styles.root}>
      <AppButton variant="ghost" size="sm" className={styles.action} onPress={onActivate}>
        <span id={id} className={styles.label} aria-live="polite">
          {t(kind === 'skill' ? 'input.shortcuts.skill' : 'input.shortcuts.file')}
        </span>
      </AppButton>
      <AppIconButton
        icon={<X size={14} aria-hidden="true" />}
        label={t('input.shortcuts.dismiss')}
        onPress={onDismiss}
        size="sm"
      />
    </div>
  );
}

export default ComposerShortcut;
