/** 基础视频播放器契约。 */
export interface VideoPlayerProps {
  sourceUrl: string;
  posterUrl?: string;
  label: string;
  onError: (error: unknown) => void;
}
