import { Toast } from '@heroui/react';
import { useMount, useUnmount } from 'ahooks';
import { Suspense, useRef } from 'react';
import { type ClientOnErrorFunction, RouterProvider } from 'react-router-dom';

import { startApiServerAddressMonitoring, stopApiServerAddressMonitoring } from '@/apis/runtime';
import { Spin } from '@/components/base/Feedback';
import DesktopWindowControls from '@/components/business/DesktopWindowControls';
import { INDEXED_DB_NAMES, STORAGE_PREFIXES } from '@/constants/storageKeys';
import { ServicesProvider } from '@/domains';
import { clearAllServiceCaches } from '@/domains/_shared/cacheRegistry';
import { useViewportLayoutScale } from '@/hooks/useViewportLayoutScale';
import { captureException, recordLoginNavigationObservation } from '@/observability';
import { resetSessionStores } from '@/store/lifecycle';
import { DEFAULT_HEROUI_THEME, ThemeApplier } from '@/theme';
import { authSessionCoordinator, type AuthSessionEvent } from '@/utils/auth/authSessionCoordinator';
import { showSessionExpiredToast } from '@/utils/error';
import { APP_ROUTE_PATH } from '@/utils/navigation/appRoute';
import { clearIndexedDbDatabases } from '@/utils/storage/localData';

import styles from './App.module.scss';
import { buildLoginPathForCurrentLocation } from './authContinuation';
import router from './router';

const UNAUTHORIZED_TOAST_DEBOUNCE_MS = 3000;
let lastUnauthorizedToastAt = 0;

const resetSessionState = (clearPersistentData = false): void => {
  clearAllServiceCaches();
  resetSessionStores();
  if (clearPersistentData) {
    void clearIndexedDbDatabases([
      INDEXED_DB_NAMES.skillDraftCache,
      STORAGE_PREFIXES.noteYjsIdbRoom,
    ]);
  }
};

const redirectToLogin = (): void => {
  if (window.location.pathname !== APP_ROUTE_PATH.AUTH_LOGIN) {
    const loginPath = buildLoginPathForCurrentLocation();
    const redirectPath =
      new URL(loginPath, window.location.origin).searchParams.get('redirect') ?? undefined;
    recordLoginNavigationObservation({
      source: 'window-replace',
      historyAction: 'REPLACE',
      fromPath: window.location.pathname,
      toPath: loginPath,
      redirectPath,
    });
    window.location.replace(loginPath);
  }
};

const handleRouterError: ClientOnErrorFunction = (error, { errorInfo }) => {
  captureException(error, {
    detector: 'router-error',
    componentStack: errorInfo?.componentStack ?? undefined,
  });
};

function PageLoadingFallback() {
  return (
    <div className={styles.pageLoadingFallback}>
      <Spin size="large" />
    </div>
  );
}

function App() {
  const unsubscribeAuthSessionRef = useRef<(() => void) | null>(null);
  const sessionEndedRef = useRef(false);
  useViewportLayoutScale();

  const handleAuthSessionEvent = (event: AuthSessionEvent): void => {
    if (event.type === 'login') {
      sessionEndedRef.current = false;
      resetSessionState();
      return;
    }

    if (sessionEndedRef.current) return;
    sessionEndedRef.current = true;
    resetSessionState(true);
    if (event.type === 'unauthorized') {
      const now = Date.now();
      if (now - lastUnauthorizedToastAt >= UNAUTHORIZED_TOAST_DEBOUNCE_MS) {
        lastUnauthorizedToastAt = now;
        showSessionExpiredToast();
      }
    }
    redirectToLogin();
  };

  useMount(() => {
    unsubscribeAuthSessionRef.current = authSessionCoordinator.subscribe(handleAuthSessionEvent);
    startApiServerAddressMonitoring();
  });

  useUnmount(() => {
    stopApiServerAddressMonitoring();
    unsubscribeAuthSessionRef.current?.();
    unsubscribeAuthSessionRef.current = null;
  });

  return (
    <ThemeApplier defaultTheme={DEFAULT_HEROUI_THEME}>
      <ServicesProvider>
        <Toast.Provider maxVisibleToasts={3} placement="top" />
        {/* 与 Chat 侧栏动画解耦：固定右上，避免随 Header 迁移产生卡顿 */}
        <DesktopWindowControls />
        <Suspense fallback={<PageLoadingFallback />}>
          <RouterProvider router={router} onError={handleRouterError} />
        </Suspense>
      </ServicesProvider>
    </ThemeApplier>
  );
}

export default App;
