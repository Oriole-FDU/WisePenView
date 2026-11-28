import { useUnmount } from 'ahooks';
import { ImagePlus, X } from 'lucide-react';
import { type ClipboardEvent, type KeyboardEvent, useRef, useState } from 'react';

import { AppButton } from '@/components/base/Button';
import AppIconButton from '@/components/base/Button/AppIconButton';
import { HiddenFileInput, TextArea } from '@/components/base/Input';
import EmojiPicker from '@/components/base/Input/EmojiPicker';

import type { CommentInputImage, CommentInputProps } from './index.type';
import styles from './style.module.scss';

export type { CommentInputImage, CommentInputProps } from './index.type';

type PendingImagePreviewProps = {
  image: CommentInputImage;
  removeLabel: string;
  onRemove(): void;
};

function PendingImagePreview({ image, removeLabel, onRemove }: PendingImagePreviewProps) {
  const [previewUrl] = useState(() => URL.createObjectURL(image.file));
  useUnmount(() => URL.revokeObjectURL(previewUrl));

  return (
    <span className={styles.pendingImage}>
      <img src={previewUrl} alt={image.file.name} />
      <AppIconButton
        icon={<X size={12} aria-hidden />}
        label={removeLabel}
        size="sm"
        className={styles.removeImageButton}
        onPress={onRemove}
      />
    </span>
  );
}

function CommentInput({
  value,
  placeholder,
  labels,
  pendingImages,
  canSubmit,
  disabled,
  autoFocus,
  imageUploadEnabled = true,
  showActions = true,
  onChange,
  onAddImages,
  onRemoveImage,
  onCancel,
  onSubmit,
}: CommentInputProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);

  const appendImages = (files: File[]) => {
    if (!imageUploadEnabled) return;
    onAddImages(files);
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((file): file is File => Boolean(file));
    appendImages(files);
  };

  const handleSubmit = () => {
    if (disabled || !canSubmit) return;
    onSubmit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key !== 'Enter' ||
      event.nativeEvent.isComposing ||
      (!event.metaKey && !event.ctrlKey)
    ) {
      return;
    }
    event.preventDefault();
    handleSubmit();
  };

  return (
    <div className={styles.composer}>
      {pendingImages.length > 0 ? (
        <div className={styles.pendingImages}>
          {pendingImages.map((image) => (
            <PendingImagePreview
              key={image.id}
              image={image}
              removeLabel={labels.removeImage(image.file.name)}
              onRemove={() => onRemoveImage(image.id)}
            />
          ))}
        </div>
      ) : null}

      <div className={styles.inputWrap}>
        <TextArea
          value={value}
          rows={1}
          autoFocus={autoFocus}
          disabled={disabled}
          className={styles.textarea}
          aria-label={placeholder}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
        />
        <div className={styles.inlineActions}>
          <EmojiPicker
            label={labels.insertEmoji}
            disabled={disabled}
            onSelect={(emojiId) => onChange(`${value}${emojiId}`)}
          />
          {imageUploadEnabled ? (
            <AppIconButton
              icon={<ImagePlus size={15} aria-hidden />}
              label={labels.addImage}
              size="sm"
              isDisabled={disabled}
              onPress={() => imageInputRef.current?.click()}
            />
          ) : null}
        </div>
      </div>

      {imageUploadEnabled ? (
        <HiddenFileInput
          ref={imageInputRef}
          className={styles.imageInput}
          accept="image/*"
          multiple
          disabled={disabled}
          onChange={(event) => {
            appendImages(Array.from(event.target.files ?? []));
            event.currentTarget.value = '';
          }}
        />
      ) : null}

      {showActions ? (
        <div className={styles.actions}>
          {onCancel && labels.cancel ? (
            <AppButton variant="ghost" size="sm" isDisabled={disabled} onPress={onCancel}>
              {labels.cancel}
            </AppButton>
          ) : null}
          <AppButton
            variant="primary"
            size="sm"
            isDisabled={disabled || !canSubmit}
            aria-busy={disabled || undefined}
            onPress={handleSubmit}
          >
            {labels.submit}
          </AppButton>
        </div>
      ) : null}
    </div>
  );
}

export default CommentInput;
