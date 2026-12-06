/** PDF 与 Office 转换预览共用的基础查看器契约。 */
export interface PdfViewerProps {
  resourceId: string;
  /** Service 已解析的预览地址；缺省时仍使用标准文档预览接口。 */
  sourceUrl?: string;
  /** Mock 模式使用该组件自己的本地 PDF fixture。 */
  useMock?: boolean;
  config?: Record<string, unknown>;
  className?: string;
  onLoadError?: (error: unknown) => void;
}
