import Hls from 'hls.js';
import { useState } from 'react';

import { getApiBaseUrl, getXDeveloper } from '@/apis/runtime';
import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';

import type { VideoPlayerProps } from './index.type';
import styles from './style.module.scss';

function createPlaybackError(reason: string, cause?: unknown) {
  return createError({
    code: FRONTEND_CLIENT_ERROR.MEDIA_PLAYBACK_INVALID,
    source: 'client',
    meta: { reason },
    cause,
  });
}

/** HLS 与原生视频共用的基础播放器。 */
export default function VideoPlayer({ sourceUrl, posterUrl, label, onError }: VideoPlayerProps) {
  const [attachVideoElement] = useState(
    () =>
      (element: HTMLVideoElement | null): (() => void) | undefined => {
        if (!element) return undefined;

        const handleNativeError = () => {
          onError(createPlaybackError('浏览器视频元素播放失败', element.error));
        };
        element.addEventListener('error', handleNativeError);

        let hls: Hls | undefined;
        if (Hls.isSupported()) {
          hls = new Hls({
            xhrSetup: (xhr, url) => {
              const apiUrl = new URL(getApiBaseUrl());
              const requestUrl = new URL(url, apiUrl);
              const isApiRequest = requestUrl.origin === apiUrl.origin;
              // 媒体服务清单依赖登录 Cookie；OSS 分片已由签名 URL 授权，必须匿名请求。
              xhr.withCredentials = isApiRequest;
              if (!isApiRequest) return;
              const developer = getXDeveloper();
              if (developer) xhr.setRequestHeader('X-Developer', developer);
            },
          });
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal) {
              onError(createPlaybackError(`HLS 播放失败：${data.details}`, data.error));
            }
          });
          hls.attachMedia(element);
          hls.loadSource(sourceUrl);
        } else {
          onError(createPlaybackError('当前浏览器不支持基于 MSE 的 HLS 视频播放'));
        }

        return () => {
          element.removeEventListener('error', handleNativeError);
          hls?.destroy();
          element.removeAttribute('src');
          element.load();
        };
      }
  );

  return (
    <video
      ref={attachVideoElement}
      className={styles.player}
      aria-label={label}
      controls
      playsInline
      preload="metadata"
      poster={posterUrl}
      crossOrigin="anonymous"
    />
  );
}
