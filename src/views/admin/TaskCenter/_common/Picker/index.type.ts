export interface PickerProps<T extends string> {
  label: string;
  value: T;
  values: readonly T[];
  describe: (key: T) => string;
  onChange: (value: T) => void;
  disabled?: boolean;
}
