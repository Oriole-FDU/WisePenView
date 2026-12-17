export interface FeedbackSelectProps {
  label: string;
  value: string | null;
  options: ReadonlyArray<{ value: string; label: string }>;
  disabled?: boolean;
  onChange: (value: string) => void;
}
