import { Select } from '@/components/base/Input';
import ListBox from '@/components/base/ListBox';

import type { FeedbackSelectProps } from './index.type';

export default function FeedbackSelect({
  label,
  value,
  options,
  disabled,
  onChange,
}: FeedbackSelectProps) {
  return (
    <Select
      aria-label={label}
      value={value}
      placeholder={label}
      isDisabled={disabled}
      onChange={(key) => {
        if (typeof key === 'string') onChange(key);
      }}
    >
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item key={option.value} id={option.value} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
