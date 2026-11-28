import { FRONTEND_CLIENT_ERROR } from '@/utils/error/codes';
import { isWisePenError, WisePenError, type WisePenErrorOptions } from '@/utils/error/WisePenError';

export const createError = (options: WisePenErrorOptions): WisePenError =>
  new WisePenError(options);

export const normalizeError = (
  error: unknown,
  defaults: Omit<WisePenErrorOptions, 'cause'> = {
    code: FRONTEND_CLIENT_ERROR.UNKNOWN,
    source: 'client',
  }
): WisePenError => (isWisePenError(error) ? error : createError({ ...defaults, cause: error }));
