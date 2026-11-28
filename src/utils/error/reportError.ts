import { toast } from '@heroui/react';

import i18n from '@/i18n';
import { captureException, type ExceptionOperation } from '@/observability';

import { parseErrorMessage } from './parseErrorMessage';
import { isWisePenError } from './WisePenError';

type ErrorToastLevel = 'warning' | 'error' | 'info';

export interface ReportErrorOptions {
  toast?: ErrorToastLevel | 'silence';
  message?: string | ((defaultMessage: string) => string);
  operation?: ExceptionOperation;
}

export function showSessionExpiredToast(): void {
  toast.danger(i18n.t('anonymous.sessionExpired', { ns: 'shell' }));
}

/** 消费异常并按需提示，文案和提示级别不参与遥测。 */
export function reportError(
  error: unknown,
  { toast: level = 'error', message, operation }: ReportErrorOptions = {}
): string {
  const supportId = captureException(error, { detector: 'error-consumed', operation });
  const knownError = isWisePenError(error) ? error : undefined;
  const { httpStatus, authSessionState } = knownError?.meta ?? {};
  if (
    level === 'silence' ||
    (httpStatus === 401 && (authSessionState === 'handled' || authSessionState === 'stale'))
  ) {
    return supportId;
  }

  const text =
    typeof message === 'function'
      ? message(parseErrorMessage(knownError))
      : (message ?? parseErrorMessage(knownError));
  if (level === 'warning') toast.warning(text);
  else if (level === 'info') toast.info(text);
  else toast.danger(text);
  return supportId;
}
