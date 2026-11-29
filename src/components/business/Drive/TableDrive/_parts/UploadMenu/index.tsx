import { Label, Separator } from '@heroui/react';
import { CloudUpload } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import Dropdown from '@/components/base/Dropdown';

import UploadMenuIcon from './_parts/UploadMenuIcon';
import type { UploadMenuItem, UploadMenuProps } from './index.type';
import styles from './style.module.scss';

function UploadMenu({ items, onSelect }: UploadMenuProps) {
  const { t } = useTranslation('drive');
  const importItem = items.find((item) => item.id === 'importNote');
  const uploadItems = items.filter((item) => item.id !== 'importNote');
  const renderItem = (item: UploadMenuItem) => (
    <Dropdown.Item key={item.id} id={item.id} textValue={item.label} isDisabled={item.disabled}>
      <UploadMenuIcon id={item.id} />
      <Label>{item.label}</Label>
    </Dropdown.Item>
  );

  if (items.length === 0) return null;

  return (
    <Dropdown>
      <AppButton variant="secondary" size="sm">
        <CloudUpload size={16} aria-hidden="true" />
        {t('uploadMenu.menu')}
      </AppButton>
      <Dropdown.Popover className={styles.menuPopover} placement="bottom start">
        <Dropdown.Menu
          aria-label={t('uploadMenu.menuAria')}
          onAction={(key) => onSelect(String(key) as UploadMenuItem['id'])}
        >
          {importItem ? <Dropdown.Section>{renderItem(importItem)}</Dropdown.Section> : null}
          {importItem && uploadItems.length > 0 ? <Separator /> : null}
          {uploadItems.length > 0 ? (
            <Dropdown.Section>{uploadItems.map(renderItem)}</Dropdown.Section>
          ) : null}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

export default UploadMenu;
