export interface ToolApprovalDialogProps {
  name: string;
  input: unknown;
  reason?: string;
  submitting: boolean;
  onDecision: (approved: boolean) => void;
}
