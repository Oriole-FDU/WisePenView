'use client';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { clsx } from 'clsx';
import { Check } from 'lucide-react';

import styles from './checkbox.module.scss';

function CheckboxControl({ className, children, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={clsx(styles.checkbox, className)}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className={styles.indicator}>
        <Check aria-hidden="true" size={13} strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
      {children}
    </CheckboxPrimitive.Root>
  );
}

const Checkbox = Object.assign(CheckboxControl, {
  Root: CheckboxPrimitive.Root,
});

export type { CheckboxRootProps as CheckboxProps } from '@base-ui/react/checkbox';
export { Checkbox };
