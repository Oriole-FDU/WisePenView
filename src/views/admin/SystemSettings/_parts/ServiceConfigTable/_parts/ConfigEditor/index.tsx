import { toast } from '@heroui/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormField, Input, TextArea } from '@/components/base/Input';
import AppAlertDialog from '@/components/business/AppAlertDialog';
import AppFormDialog from '@/components/business/AppFormDialog';
import { useAdminService } from '@/domains';
import { CONFIG_REVISION_CONFLICT } from '@/domains/Admin';
import { useApi } from '@/hooks/useApi';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { isWisePenError, parseErrorMessage } from '@/utils/error';

import { collectValue, describeConfig, fieldError } from './_common/fields';
import type { ConfigEditorProps } from './index.type';
import styles from './style.module.scss';

export default function ConfigEditor({ config, revision, onClose }: ConfigEditorProps) {
  const { t } = useTranslation('admin');
  const admin = useAdminService();
  const [model] = useState(() => describeConfig(config));
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const submitting = useRef(false);
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState('');
  const form = useFormValidation<Record<string, string>, string>({
    initialValues: () => Object.fromEntries(model.fields.map((f) => [f.key, f.initial])),
    fields: model.fields.map((f) => f.key),
    validateField: (key, values) => {
      const field = model.fields.find((f) => f.key === key);
      if (!field) return;
      const message = fieldError(field, values[key]);
      return message && t(`settings.${message}`);
    },
  });
  const dirty = model.fields.some((f) => form.values[f.key] !== f.initial);
  const { run: publish, loading } = useApi(admin.publishConfig, {
    manual: true,
    onFinally: () => {
      submitting.current = false;
    },
    onSuccess: (result) => {
      if (!result.published) {
        setError(t('settings.unpublished'));
        return;
      }
      toast.success(t(config.restartRequired ? 'settings.publishedRestart' : 'settings.published'));
      onClose(true);
    },
    onError: (cause) => {
      if (
        isWisePenError(cause) &&
        cause.source === 'api' &&
        cause.code === CONFIG_REVISION_CONFLICT
      ) {
        setConflict(true);
        setError(t('settings.conflict'));
      } else {
        setError(parseErrorMessage(cause));
      }
    },
  });
  const guard = useUnsavedChangesGuard(dirty || loading);
  const requestClose = () => {
    if (!loading) {
      if (dirty) setConfirmDiscard(true);
      else onClose(conflict);
    }
  };
  const submit = () => {
    if (submitting.current || conflict || !form.validateForm()) return;
    const value = collectValue(model, form.values);
    if (value === null) {
      setError(t('settings.invalid'));
      return;
    }
    setError('');
    submitting.current = true;
    publish({ code: config.code, revision, value });
  };
  return (
    <>
      <AppFormDialog
        isOpen
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        onCancel={requestClose}
        title={config.name}
        description={config.description}
        confirmText={t('settings.publish')}
        isSubmitting={loading}
        isSubmitDisabled={conflict || (config.exists && !dirty)}
        onSubmit={submit}
        bodyClassName={styles.fields}
        size="lg"
      >
        {model.fields.map((field) => {
          const type = field.schema.type;
          const structured = !['integer', 'number', 'string', 'boolean'].includes(String(type));
          const sensitive = /pass(word)?|secret|credential|access[-_]?key/i.test(field.key);
          return (
            <FormField
              key={field.key}
              label={structured ? t('settings.jsonField', { name: field.label }) : field.label}
              value={form.values[field.key]}
              isRequired={field.required && (type !== 'string' || Boolean(field.schema.minLength))}
              isDisabled={loading}
              help={{
                label: t('settings.fieldRules', { name: field.label }),
                content: (
                  <pre className={styles.rules}>{JSON.stringify(field.schema, null, 2)}</pre>
                ),
              }}
              onChange={(value) => {
                form.changeField(field.key, value);
                if (!conflict) setError('');
              }}
              onBlur={() => form.blurField(field.key)}
              errorMessage={form.errors[field.key]}
            >
              {structured ? (
                <TextArea rows={7} spellCheck={false} aria-label={field.label} />
              ) : (
                <Input
                  type={sensitive ? 'password' : 'text'}
                  autoComplete="off"
                  inputMode={type === 'integer' ? 'numeric' : undefined}
                />
              )}
            </FormField>
          );
        })}
        {config.restartRequired && <p>{t('settings.restart')}</p>}
        {error && <p role="alert">{error}</p>}
      </AppFormDialog>
      <AppAlertDialog
        isOpen={confirmDiscard || guard.isBlocked}
        type="warning"
        title={t('settings.leave')}
        description={t('settings.discardHint')}
        confirmText={t('common:overlay.discard')}
        cancelText={t('settings.keep')}
        isConfirmDisabled={loading}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmDiscard(false);
            guard.reset();
          }
        }}
        onCancel={() => {
          setConfirmDiscard(false);
          guard.reset();
        }}
        onConfirm={() => {
          if (guard.isBlocked) guard.proceed();
          else onClose(conflict);
        }}
      />
    </>
  );
}
