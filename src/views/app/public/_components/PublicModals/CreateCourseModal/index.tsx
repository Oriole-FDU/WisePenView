import { toast } from '@heroui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import AppModal from '@/components/base/AppModal';
import { AppButton } from '@/components/base/Button';
import { FormField, Input, TextArea } from '@/components/base/Input';
import { useCourseService } from '@/domains';
import type { CreateCourseRequest } from '@/domains/Course';
import { useApi } from '@/hooks/useApi';
import { createUuid } from '@/utils/random/createUuid';

import type { CreateCourseModalProps } from './index.type';
import styles from './style.module.scss';

interface CourseCreateFormValues {
  name: string;
  description: string;
  term: string;
  category: string;
}

const DEFAULT_FORM_VALUES: CourseCreateFormValues = {
  name: '',
  description: '',
  term: '',
  category: '',
};

const toCreateCourseRequest = (form: CourseCreateFormValues) => ({
  name: form.name.trim(),
  description: form.description.trim(),
  term: form.term.trim(),
  category: form.category.trim() || undefined,
});

function CreateCourseModal({ isOpen, onOpenChange, onCreated }: CreateCourseModalProps) {
  const { t } = useTranslation(['course', 'common']);
  const courseService = useCourseService();
  const [form, setForm] = useState<CourseCreateFormValues>(DEFAULT_FORM_VALUES);
  const [pending, setPending] = useState<CreateCourseRequest>();
  const request = useApi((payload: CreateCourseRequest) => courseService.createCourse(payload), {
    manual: true,
    onSuccess: (courseId) => {
      setPending(undefined);
      toast.success(t('create.success'));
      setForm(DEFAULT_FORM_VALUES);
      onOpenChange(false);
      onCreated(courseId);
    },
  });

  const handleCreate = () => {
    if (!form.name.trim() || !form.description.trim() || !form.term.trim()) {
      toast.warning(t('create.required'));
      return;
    }
    if (request.loading) return;
    const payload = pending ?? { requestId: createUuid(), ...toCreateCourseRequest(form) };
    setPending(payload);
    request.run(payload);
  };

  return (
    <AppModal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={t('create.title')}
      description={t('create.description')}
      size="md"
      isDismissable={!request.loading}
      actions={
        <>
          <AppButton
            variant="secondary"
            isDisabled={request.loading}
            onPress={() => onOpenChange(false)}
          >
            {t('actions.cancel', { ns: 'common' })}
          </AppButton>
          <AppButton variant="primary" isPending={request.loading} onPress={handleCreate}>
            {t(request.error && pending ? 'create.retry' : 'create.confirm')}
          </AppButton>
        </>
      }
    >
      <div className={styles.createForm}>
        {request.error && pending ? <p role="status">{t('create.pending')}</p> : null}
        <FormField
          label={t('create.name')}
          isDisabled={Boolean(pending)}
          value={form.name}
          onChange={(name) => setForm((current) => ({ ...current, name }))}
          aria-label={t('create.name')}
          isRequired
        >
          <Input placeholder={t('create.namePlaceholder')} />
        </FormField>
        <FormField
          label={t('create.term')}
          isDisabled={Boolean(pending)}
          value={form.term}
          onChange={(term) => setForm((current) => ({ ...current, term }))}
          aria-label={t('create.term')}
          isRequired
        >
          <Input placeholder={t('create.termPlaceholder')} />
        </FormField>
        <FormField
          label={t('create.category')}
          isDisabled={Boolean(pending)}
          value={form.category}
          onChange={(category) => setForm((current) => ({ ...current, category }))}
          aria-label={t('create.category')}
        >
          <Input placeholder={t('create.categoryPlaceholder')} />
        </FormField>
        <FormField
          label={t('create.intro')}
          isDisabled={Boolean(pending)}
          value={form.description}
          onChange={(description) => setForm((current) => ({ ...current, description }))}
          aria-label={t('create.intro')}
          isRequired
        >
          <TextArea rows={4} placeholder={t('create.introPlaceholder')} />
        </FormField>
      </div>
    </AppModal>
  );
}

export default CreateCourseModal;
