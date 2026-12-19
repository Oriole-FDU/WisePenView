import { useTranslation } from 'react-i18next';

import { DEGREE, IDENTITY, SEX, USER_STATUS, USER_VERIFICATION } from '@/domains/User';

export function useUserLabels() {
  const { t } = useTranslation(['admin', 'profile', 'shell']);
  const roles = IDENTITY.options.map(({ value, key }) => ({
    value,
    label: t(`role.${key}`, { ns: 'shell' }),
  }));
  const statuses = USER_STATUS.options.map(({ value }) => ({
    value,
    label: t(`users.state.${value}`),
  }));
  const modes = USER_VERIFICATION.options.map(({ value }) => ({
    value,
    label: t(`header.verification.${value}`, { ns: 'profile' }),
  }));
  const sexes = SEX.options.map(({ value }) => ({
    value,
    label: t(`enum.sex.${value}`, { ns: 'profile' }),
  }));
  const degrees = DEGREE.options.map(({ value }) => ({
    value,
    label: t(`enum.degreeLevel.${value}`, { ns: 'profile' }),
  }));
  return { roles, statuses, modes, sexes, degrees };
}
