export interface VideoPlayerProps {
  sourceUrl: string;
  posterUrl?: string;
  label: string;
  onError: (error: unknown) => void;
}
