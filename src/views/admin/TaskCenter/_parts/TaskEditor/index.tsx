import { toast } from '@heroui/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { FormField, HiddenFileInput, Input, TextArea } from '@/components/base/Input';
import AppFormDialog from '@/components/business/AppFormDialog';
import UnsavedChangesDialog from '@/components/business/UnsavedChangesDialog';
import { useAdminService } from '@/domains';
import { type TaskDraft, type TaskType, taskTypes } from '@/domains/Admin';
import { IDENTITY } from '@/domains/User';
import { useApi } from '@/hooks/useApi';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { parseErrorMessage } from '@/utils/error';

import { downloadCsv, header, type ImportResult, parseUsers } from '../../_common/csv';
import { validId } from '../../_common/model';
import Picker from '../../_common/Picker';
import styles from '../../_common/style.module.scss';
import type { TaskEditorProps } from './index.type';

export default function TaskEditor({ onClose, onCreated }: TaskEditorProps) {
  const { t } = useTranslation('admin');
  const service = useAdminService();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<TaskType>('USER_REGISTER');
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState<ImportResult>({ users: [] });
  const [reading, setReading] = useState(false);
  const [source, setSource] = useState('');
  const [version, setVersion] = useState('');
  const [targetName, setTargetName] = useState('');
  const [path, setPath] = useState('');
  const [ids, setIds] = useState('');
  const [discard, setDiscard] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const save = useApi((draft: TaskDraft) => service.createTask(draft), {
    manual: true,
    showErrorToast: false,
    onSuccess: (id) => {
      toast.success(t('tasks.created', { id }));
      onCreated(id);
    },
  });
  const busy = reading || save.loading;

  const targets = [...new Set(ids.split(/[,，;；\s]+/).filter(Boolean))];
  const folders = path.trim() ? path.split('/').map((segment) => segment.trim()) : [];
  const badVersion = !!version && (!/^\d+$/.test(version) || Number(version) > 2147483647);
  const badTargets = !targets.length || !targets.every(validId);
  const badPath = folders.some((segment) => !segment);
  const title = name.trim();
  async function load(file: File) {
    setReading(true);
    setFileName(file.name);
    setResult({ users: [] });
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      setResult(parseUsers(text));
    } catch {
      setResult({ users: [], issue: 'readError' });
    } finally {
      setReading(false);
    }
  }
  function submit() {
    setSubmitted(true);
    if (busy || !title || title.length > 128) return;
    if (kind === 'USER_REGISTER') {
      if (result.users.length) save.run({ type: kind, name: title, meta: { users: result.users } });
      return;
    }
    if (badVersion || badTargets || badPath || !source.trim()) return;
    save.run({
      type: kind,
      name: title,
      meta: {
        sourceResourceId: source.trim(),
        sourceVersion: version ? Number(version) : undefined,
        targetResourceName: targetName.trim() || undefined,
        targetFolderPath: folders,
        createFolderIfAbsent: true,
        targetUserIds: targets,
      },
    });
  }
  const dirty = Boolean(
    name || result.users.length || source || path || ids || targetName || version
  );
  const guard = useUnsavedChangesGuard(dirty || busy);
  function close() {
    if (!busy) {
      if (dirty) setDiscard(true);
      else onClose();
    }
  }
  return (
    <>
      <AppFormDialog
        isOpen
        size="lg"
        title={t('tasks.create')}
        confirmText={t('tasks.save')}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        onCancel={close}
        onSubmit={submit}
        isSubmitting={save.loading}
        isSubmitDisabled={reading}
      >
        <div className={styles.stack}>
          <FormField
            label={t('tasks.name')}
            value={name}
            onChange={setName}
            isRequired
            isDisabled={busy}
            errorMessage={
              submitted && (!title || title.length > 128) ? t('tasks.badName') : undefined
            }
          >
            <Input maxLength={128} />
          </FormField>
          <Picker
            label={t('tasks.type')}
            values={taskTypes}
            value={kind}
            disabled={busy}
            describe={(key) => t(`tasks.kind.${key}`)}
            onChange={(type) => {
              setKind(type);
              setSubmitted(false);
            }}
          />
          {kind === 'USER_REGISTER' ? (
            <>
              <div className={styles.row}>
                <AppButton
                  type="button"
                  variant="secondary"
                  onPress={() => downloadCsv('users.csv', [header])}
                >
                  {t('tasks.template')}
                </AppButton>
                <AppButton
                  type="button"
                  isDisabled={busy}
                  onPress={() => fileInput.current?.click()}
                >
                  {t('tasks.file')}
                </AppButton>
                <HiddenFileInput
                  ref={fileInput}
                  accept=".csv,text/csv"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    // 允许修正后再次选择同名文件，读取失败由 load 转换为表单错误。
                    if (file) void load(file);
                  }}
                />
                {fileName && <span role="status">{fileName}</span>}
              </div>
              <small className={styles.muted}>{t('tasks.csvNote')}</small>
              {reading && <span role="status">{t('tasks.loading')}</span>}
              {result.issue ? (
                <p className={styles.error} role="alert">
                  {result.row && t('tasks.row', { row: result.row })}
                  {t(`tasks.issue.${result.issue}`)}
                </p>
              ) : (
                submitted &&
                !result.users.length &&
                !reading && (
                  <p role="alert" className={styles.error}>
                    {t('tasks.issue.emptyFile')}
                  </p>
                )
              )}
              {!!result.users.length && (
                <>
                  <strong>{t('tasks.preview', { count: result.users.length })}</strong>
                  <div className={styles.preview}>
                    <table>
                      <thead>
                        <tr>
                          {header.map((key) => (
                            <th key={key}>{key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.users.slice(0, 20).map((user) => (
                          <tr key={user.username}>
                            <td>{user.username}</td>
                            <td>
                              {user.identityType === IDENTITY.STUDENT
                                ? t('tasks.student')
                                : t('tasks.teacher')}
                            </td>
                            <td>{user.realName}</td>
                            <td>{user.campusNo}</td>
                            <td>{user.email}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <FormField
                label={t('tasks.source')}
                isDisabled={busy}
                value={source}
                onChange={setSource}
                isRequired
                errorMessage={submitted && !source.trim() ? t('tasks.required') : undefined}
              >
                <Input />
              </FormField>
              <FormField
                label={t('tasks.version')}
                value={version}
                isDisabled={busy}
                onChange={setVersion}
                errorMessage={submitted && badVersion ? t('tasks.badVersion') : undefined}
              >
                <Input inputMode="numeric" placeholder={t('tasks.latest')} />
              </FormField>
              <FormField
                label={t('tasks.targetName')}
                value={targetName}
                isDisabled={busy}
                onChange={setTargetName}
              >
                <Input placeholder={t('tasks.original')} />
              </FormField>
              <FormField
                label={t('tasks.path')}
                isDisabled={busy}
                value={path}
                onChange={setPath}
                errorMessage={submitted && badPath ? t('tasks.badPath') : undefined}
              >
                <Input placeholder={t('tasks.pathExample')} />
              </FormField>
              <FormField
                label={t('tasks.ids')}
                value={ids}
                onChange={setIds}
                isDisabled={busy}
                isRequired
                errorMessage={submitted && badTargets ? t('tasks.badIds') : undefined}
              >
                <TextArea rows={3} placeholder={t('tasks.idsExample')} />
              </FormField>
              {!badTargets && <small>{t('tasks.targetCount', { count: targets.length })}</small>}
            </>
          )}
          {save.error && (
            <p className={styles.error} role="alert">
              {parseErrorMessage(save.error)} {t('tasks.verify')}
            </p>
          )}
        </div>
      </AppFormDialog>
      <UnsavedChangesDialog
        isOpen={discard || guard.isBlocked}
        isLoading={busy}
        title={t('tasks.discard')}
        description={t('tasks.discardNote')}
        confirmText={t('tasks.leave')}
        cancelText={t('tasks.stay')}
        onCancel={() => {
          guard.reset();
          setDiscard(false);
        }}
        onConfirm={() => {
          if (guard.isBlocked) guard.proceed();
          else onClose();
        }}
      />
    </>
  );
}
