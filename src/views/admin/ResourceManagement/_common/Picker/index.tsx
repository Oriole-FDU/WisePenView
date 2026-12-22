import { Select } from '@/components/base/Input';
import ListBox from '@/components/base/ListBox';

import type { PickerProps } from './index.type';
export default function Picker<T extends string>({
  label,
  values,
  value,
  describe,
  onChange,
  disabled,
}: PickerProps<T>) {
  return (
    <Select
      aria-label={label}
      value={value}
      isDisabled={disabled}
      onChange={(key) => {
        const selected = values.find((option) => option === key);
        if (selected) onChange(selected);
      }}
    >
      <Select.Trigger />
      <Select.Popover>
        <ListBox>
          {values.map((key) => (
            <ListBox.Item key={key} id={key} textValue={describe(key)}>
              {describe(key)}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
