import { type ChangeEvent, type RefObject, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useNoteService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';

import { usePendingNoteImportStore } from '../_common/store/usePendingNoteImportStore';

export const MARKDOWN_NOTE_FILE_ACCEPT = '.md,.markdown,text/markdown,text/x-markdown';

interface ImportedMarkdownNote {
  resourceId: string;
  title: string;
}

interface UseMarkdownNoteImportOptions {
  getPathTagId?: () => string | undefined;
  onSuccess: (note: ImportedMarkdownNote) => void;
  onError?: () => void;
}

interface UseMarkdownNoteImportResult {
  fileInputRef: RefObject<HTMLInputElement | null>;
  importing: boolean;
  openFilePicker: () => void;
  handleFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

function isMarkdownFile(fileName: string): boolean {
  const normalizedName = fileName.trim().toLowerCase();
  return normalizedName.endsWith('.md') || normalizedName.endsWith('.markdown');
}

function resolveNoteTitle(fileName: string, untitledTitle: string): string {
  const title = fileName.replace(/\.(?:md|markdown)$/i, '').trim();
  return title || untitledTitle;
}

export function useMarkdownNoteImport({
  getPathTagId,
  onSuccess,
  onError,
}: UseMarkdownNoteImportOptions): UseMarkdownNoteImportResult {
  const { t } = useTranslation('note');
  const noteService = useNoteService();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { loading: importing, run: importMarkdownNote } = useApi(
    async (file: File) => {
      if (!isMarkdownFile(file.name)) {
        throw createError({
          code: FRONTEND_CLIENT_ERROR.DOCUMENT_UNSUPPORTED_TYPE,
          source: 'client',
        });
      }

      const title = resolveNoteTitle(file.name, t('title.untitled'));
      const markdown = (await file.text()).replace(/^\uFEFF/, '');
      const { resourceId } = await noteService.createNote({
        title,
        pathTagId: getPathTagId?.(),
      });
      if (!resourceId) {
        throw createError({
          code: FRONTEND_CLIENT_ERROR.NOTE_CREATE_RESOURCE_ID_MISSING,
          source: 'client',
        });
      }

      usePendingNoteImportStore.getState().setPendingImport(resourceId, {
        markdown,
        sourceFileName: file.name,
      });

      return {
        resourceId,
        title,
      };
    },
    {
      manual: true,
      onSuccess,
      onErrorEffect: () => {
        onError?.();
      },
    }
  );

  const openFilePicker = () => {
    if (importing) return;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) {
      importMarkdownNote(file);
    }
  };

  return {
    fileInputRef,
    importing,
    openFilePicker,
    handleFileChange,
  };
}
