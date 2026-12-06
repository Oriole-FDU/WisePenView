import { recordContextEvent } from './pipeline';
import { normalizeApiEndpoint, sanitizePath } from './privacy';

export type LoginNavigationSource = 'router' | 'router-initial' | 'window-replace';

export interface LoginNavigationObservation {
  source: LoginNavigationSource;
  historyAction: string;
  fromPath?: string;
  toPath: string;
  redirectPath?: string;
}

const normalizeNavigationPath = (value: string): string =>
  normalizeApiEndpoint(sanitizePath(value));

export const recordLoginNavigationObservation = ({
  source,
  historyAction,
  fromPath,
  toPath,
  redirectPath,
}: LoginNavigationObservation): boolean =>
  recordContextEvent({
    name: 'frontend.login_navigation',
    severity: 'INFO',
    message: `Navigation to login: ${source}`,
    attributes: {
      'navigation.source': source,
      'navigation.history_action': historyAction,
      ...(fromPath ? { 'auth.redirect_from': normalizeNavigationPath(fromPath) } : {}),
      'auth.redirect_to': normalizeNavigationPath(toPath),
      ...(redirectPath
        ? { 'auth.redirect_after_login': normalizeNavigationPath(redirectPath) }
        : {}),
    },
  });
