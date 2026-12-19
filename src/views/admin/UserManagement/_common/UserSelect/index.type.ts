export interface UserSelectProps<T extends string | number> {
  label: string;
  options: { value: T; label: string }[];
  value?: T;
  placeholder?: string;
  onChange: (value: T) => void;
  disabled?: boolean;
  compact?: boolean;
  error?: string;
}
