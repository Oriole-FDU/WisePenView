import { toast } from '@heroui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormField, Input, PasswordInput } from '@/components/base/Input';
import AppAlertDialog from '@/components/business/AppAlertDialog';
import AppFormDialog from '@/components/business/AppFormDialog';
import UnsavedChangesDialog from '@/components/business/UnsavedChangesDialog';
import { useAdminService } from '@/domains';
import { IDENTITY, USER_STATUS, USER_VERIFICATION } from '@/domains/User';
import { useApi } from '@/hooks/useApi';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { isWisePenError, parseErrorMessage } from '@/utils/error';

import UserSelect from '../../_common/UserSelect';
import { useUserLabels } from '../../_common/useUserLabels';
import {
  accountPatch,
  accountText,
  createPayload,
  type Draft,
  type Field,
  fieldsFor,
  initialDraft,
  issue,
  profilePatch,
  profileText,
} from './_common/model';
import type { UserEditorProps } from './index.type';
import styles from './style.module.scss';

export default function UserEditor({ target, onClose, onSaved }: UserEditorProps) {
  const { t } = useTranslation(['admin', 'common', 'profile', 'auth']);
  const { roles, statuses, modes, sexes, degrees } = useUserLabels();
  const service = useAdminService();
  const [initial] = useState(() => initialDraft(target));
  const [discard, setDiscard] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [failure, setFailure] = useState<{ message: string; field?: Field }>();
  const fields = fieldsFor(target);
  const form = useFormValidation<Draft, Field>({
    initialValues: initial,
    fields,
    validateField: (key, values) => {
      const error = issue(key, values, initial, target);
      return error ? t(`users.${error}`) : undefined;
    },
    isFieldEmpty: (key, values) => values[key] === '' || values[key] === undefined,
  });
  const { values, changeField, blurField } = form;
  const dirty = fields.some((key) => values[key] !== initial[key]);
  const creating = target.kind === 'create';
  const reset = target.kind === 'reset';
  const name = target.kind === 'create' ? values.username : target.user.username || target.user.id;
  const changedIdentity = values.identityType !== initial.identityType;
  const invalidatesSessions =
    reset || (!creating && (changedIdentity || values.status !== initial.status));
  const sensitive = creating
    ? values.identityType === IDENTITY.ADMIN
    : invalidatesSessions || values.verificationMode !== initial.verificationMode;
  const save = useApi(
    async () => {
      switch (target.kind) {
        case 'create':
          return service.createUser(createPayload(values));
        case 'account':
          return service.changeUserInfo(accountPatch(target.user.id, values, initial));
        case 'profile':
          return service.changeUserProfile(profilePatch(target.user.id, values, initial));
        case 'reset':
          return service.resetPassword({ userId: target.user.id, newPassword: values.password });
      }
    },
    {
      manual: true,
      onSuccess: (id) => {
        toast.success(
          id ? t('users.created', { id }) : t(reset ? 'users.resetDone' : 'users.saved')
        );
        onSaved(id || undefined);
      },
      onError: (error) => {
        const code = isWisePenError(error) ? error.code : undefined;
        const field = code === 3211 ? 'username' : code === 3212 ? 'campusNo' : undefined;
        setFailure({ field, message: parseErrorMessage(error) });
      },
    }
  );
  const guard = useUnsavedChangesGuard(dirty || save.loading);
  const submit = () => {
    if (save.loading || !form.validateForm()) return;
    setFailure(undefined);
    if (sensitive) setConfirm(true);
    else save.run();
  };
  const disabled = save.loading;
  const errorFor = (field: Field) =>
    form.errors[field] ?? (failure?.field === field ? failure.message : undefined);
  const passwordFields = (['password', 'repeat'] as const).map((key) => {
    const label =
      key === 'repeat' ? t('users.repeat') : t(reset ? 'users.newPassword' : 'users.password');
    return (
      <FormField
        key={key}
        label={label}
        value={values[key]}
        onChange={(value) => changeField(key, value, ['repeat'])}
        onBlur={() => blurField(key)}
        errorMessage={errorFor(key)}
        isDisabled={disabled}
        isRequired={reset || !!values.password}
      >
        <PasswordInput
          autoComplete="new-password"
          placeholder={creating && key === 'password' ? t('users.defaultPassword') : undefined}
          showPasswordLabel={t('common.showPassword', { ns: 'auth' })}
          hidePasswordLabel={t('common.hidePassword', { ns: 'auth' })}
        />
      </FormField>
    );
  });
  const textField = (key: (typeof accountText)[number] | (typeof profileText)[number]) => {
    const label =
      key === 'username' || key === 'campusNo' || key === 'email' || key === 'mobile'
        ? t(`users.${key}`)
        : t(`form.field.${key}.label`, { ns: 'profile' });
    const required =
      key === 'username' ||
      (key === 'email' && !!values.verificationMode) ||
      (key === 'campusNo' &&
        values.verificationMode === USER_VERIFICATION.CAMPUS_IDENTITY_PROVIDER);
    return (
      <FormField
        key={key}
        label={label}
        isRequired={required}
        isDisabled={disabled}
        value={values[key]}
        onChange={(value) => {
          changeField(key, value);
          if (failure?.field === key) setFailure(undefined);
        }}
        onBlur={() => blurField(key)}
        errorMessage={errorFor(key)}
      >
        <Input autoComplete="off" />
      </FormField>
    );
  };
  const changeWarning = () => {
    if (!changedIdentity && !(creating && values.identityType === IDENTITY.ADMIN)) return;
    if (values.identityType === IDENTITY.ADMIN) return t('users.toAdmin');
    if (creating) return;
    if (values.identityType === IDENTITY.STUDENT) return t('users.toStudent');
    if (values.identityType === IDENTITY.TEACHER) return t('users.toTeacher');
  };
  const unchanged =
    (target.kind === 'account' &&
      Object.keys(accountPatch(target.user.id, values, initial)).length === 1) ||
    (target.kind === 'profile' &&
      Object.keys(profilePatch(target.user.id, values, initial)).length === 1);
  return (
    <>
      <AppFormDialog
        isOpen
        title={t(`users.${target.kind}`)}
        description={target.kind === 'create' ? undefined : name + ' · ' + target.user.id}
        size={reset ? 'sm' : 'lg'}
        onOpenChange={(open) => {
          if (!open) {
            if (dirty) setDiscard(true);
            else onClose();
          }
        }}
        isSubmitting={disabled}
        isSubmitDisabled={unchanged}
        onSubmit={submit}
        confirmText={
          reset
            ? t('users.reset')
            : t(creating ? 'actions.create' : 'actions.save', { ns: 'common' })
        }
      >
        <div className={styles.grid}>
          {(creating || target.kind === 'account') && (
            <>
              {accountText.map(textField)}
              <UserSelect
                label={t('users.identityType')}
                options={roles}
                value={values.identityType}
                disabled={disabled}
                onChange={(value) => changeField('identityType', value)}
              />
              <UserSelect
                label={t('users.status')}
                options={statuses}
                value={values.status}
                disabled={disabled}
                onChange={(value) => changeField('status', value, ['verificationMode'])}
                error={errorFor('status')}
              />
              <UserSelect
                label={t('users.verificationMode')}
                options={[{ value: 'none', label: t('users.none') }, ...modes]}
                disabled={disabled || !!initial.verificationMode}
                value={values.verificationMode ?? 'none'}
                onChange={(value) => {
                  const mode = USER_VERIFICATION.isValue(value) ? value : undefined;
                  form.changeValues(
                    {
                      verificationMode: mode,
                      status:
                        values.status === USER_STATUS.BANNED
                          ? values.status
                          : mode
                            ? USER_STATUS.NORMAL
                            : USER_STATUS.UNIDENTIFIED,
                    },
                    ['verificationMode', 'status', 'email', 'campusNo']
                  );
                }}
                error={errorFor('verificationMode')}
              />
            </>
          )}
          {target.kind === 'profile' && (
            <>
              <UserSelect
                label={t('form.field.sex.label', { ns: 'profile' })}
                options={sexes}
                value={values.sex}
                disabled={disabled}
                onChange={(value) => changeField('sex', value)}
              />
              <UserSelect
                label={t('form.field.degreeLevel.label', { ns: 'profile' })}
                options={degrees}
                value={values.degreeLevel}
                disabled={disabled}
                onChange={(value) => changeField('degreeLevel', value)}
              />
              {profileText.map(textField)}
            </>
          )}
          {(creating || reset) && passwordFields}
        </div>
        {failure && !failure.field && (
          <p className={styles.error} role="alert">
            {failure.message}
          </p>
        )}
      </AppFormDialog>
      <AppAlertDialog
        type="warning"
        isOpen={confirm}
        title={t(
          reset ? 'users.confirmReset' : creating ? 'users.confirmCreate' : 'users.confirmChange',
          { name }
        )}
        description={[changeWarning(), invalidatesSessions && t('users.signOut')]
          .filter(Boolean)
          .join(' ')}
        onOpenChange={setConfirm}
        onConfirm={() => {
          setConfirm(false);
          save.run();
        }}
        confirmText={reset ? t('users.reset') : t('actions.confirm', { ns: 'common' })}
      />
      <UnsavedChangesDialog
        isOpen={discard || guard.isBlocked}
        isLoading={disabled}
        title={t('users.discardTitle')}
        description={t('users.discardNote')}
        cancelText={t('users.continue')}
        confirmText={t('users.discard')}
        onCancel={() => {
          setDiscard(false);
          guard.reset();
        }}
        onConfirm={() => {
          if (guard.isBlocked) guard.proceed();
          else onClose();
        }}
      />
    </>
  );
}
