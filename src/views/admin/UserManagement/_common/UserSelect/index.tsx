import { ErrorMessage } from '@heroui/react';

import { Select } from '@/components/base/Input';
import ListBox from '@/components/base/ListBox';

import type { UserSelectProps } from './index.type';
export default function UserSelect<T extends string | number>({
  label,
  options,
  value,
  placeholder,
  onChange,
  disabled,
  compact,
  error,
}: UserSelectProps<T>) {
  return (
    <Select
      aria-label={compact ? label : undefined}
      label={compact ? undefined : label}
      value={value === undefined ? null : String(value)}
      placeholder={placeholder ?? label}
      isDisabled={disabled}
      isInvalid={!!error}
      onChange={(key) => {
        const option = options.find((item) => String(item.value) === key);
        if (option) onChange(option.value);
      }}
    >
      <Select.Trigger />
      <Select.Popover>
        <ListBox>
          {options.map((item) => (
            <ListBox.Item key={item.value} id={String(item.value)} textValue={item.label}>
              {item.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </Select>
  );
}
