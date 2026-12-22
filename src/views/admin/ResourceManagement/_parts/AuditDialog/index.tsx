import { toast } from '@heroui/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormField, TextArea } from '@/components/base/Input';
import AppAlertDialog from '@/components/business/AppAlertDialog';
import UnsavedChangesDialog from '@/components/business/UnsavedChangesDialog';
import { useAdminService } from '@/domains';
import { MARKET_CONFLICT, MARKET_MISSING } from '@/domains/Admin';
import { useApi } from '@/hooks/useApi';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { isWisePenError, parseErrorMessage } from '@/utils/error';

import styles from '../../_common/style.module.scss';
import type { AuditDialogProps } from './index.type';

export default function AuditDialog({
  row,
  sale,
  target,
  onClose,
  onDone,
  onReload,
}: AuditDialogProps) {
  const { t } = useTranslation('admin');
  const service = useAdminService();
  const lock = useRef(false);
  const [discard, setDiscard] = useState(false);
  const required = target === 'BANNED' || target === 'REJECTED';
  const form = useFormValidation<{ message: string }, 'message'>({
    initialValues: { message: '' },
    fields: ['message'],
    isFieldEmpty: (_, values) => !values.message,
    validateField: (_, values) =>
      required && !values.message.trim() ? t('market.required') : undefined,
  });
  const request = useApi(service.auditSale, {
    manual: true,
    showErrorToast: false,
    onFinally: () => {
      lock.current = false;
    },
    onSuccess: () => {
      toast.success(t('market.success', { status: t(`market.state.${target}`) }));
      onDone();
    },
  });
  const error = request.error;
  const conflict =
    isWisePenError(error) &&
    error.source === 'api' &&
    (error.code === MARKET_CONFLICT || error.code === MARKET_MISSING);
  const dirty = !!form.values.message;
  const guard = useUnsavedChangesGuard(dirty || request.loading);
  function close() {
    if (lock.current) return;
    if (dirty) setDiscard(true);
    else if (error) onReload();
    else onClose();
  }
  function submit() {
    if (lock.current || error || !form.validateForm()) return;
    lock.current = true;
    request.run({
      resourceId: row.resourceId,
      marketGroupId: row.marketGroupId,
      offerVersion: sale.offerVersion,
      expectedStatus: sale.status,
      expectedOfferIds: sale.marketSaleTiers.map((tier) => tier.offerId),
      status: target,
      auditMessage: form.values.message.trim() || undefined,
    });
  }
  return (
    <>
      <AppAlertDialog
        isOpen
        type={target === 'PUBLISHED' ? 'confirm' : 'danger'}
        title={t(`market.do.${target}`)}
        description={t(`market.consequence.${target}`)}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        onConfirm={submit}
        isConfirmDisabled={!!error}
        isConfirmLoading={request.loading}
        confirmText={t('market.confirm', { action: t(`market.do.${target}`) })}
        cancelText={error ? t('market.reread') : t('market.cancel')}
      >
        <div className={styles.stack}>
          <strong>
            {row.resourceName} · v{sale.offerVersion}
          </strong>
          <span>
            {t('market.group')} · {row.marketGroupId}
          </span>
          <FormField
            label={t('market.reason')}
            isRequired={required}
            value={form.values.message}
            onChange={(v) => form.changeField('message', v)}
            onBlur={() => form.blurField('message')}
            isDisabled={request.loading}
            errorMessage={form.errors.message}
          >
            <TextArea rows={3} readOnly={!!error} />
          </FormField>
          {error && (
            <p className={styles.error} role="alert">
              {conflict
                ? t('market.conflict')
                : parseErrorMessage(error) + ' ' + t('market.uncertain')}
            </p>
          )}
        </div>
      </AppAlertDialog>
      <UnsavedChangesDialog
        isOpen={discard || guard.isBlocked}
        isLoading={request.loading}
        title={t('market.discard')}
        description={t('market.discardNote')}
        confirmText={t('market.leave')}
        cancelText={t('market.stay')}
        onCancel={() => {
          guard.reset();
          setDiscard(false);
        }}
        onConfirm={() => {
          if (guard.isBlocked) guard.proceed();
          else if (error) onReload();
          else onClose();
        }}
      />
    </>
  );
}
