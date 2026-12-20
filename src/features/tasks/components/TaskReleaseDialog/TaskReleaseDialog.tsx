import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export interface TaskReleaseDialogProps {
  open: boolean;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Confirmation for voluntary release.
 *
 * Release is deliberately described as giving work back, not as administrative
 * reassignment: the Task returns to the available pool and the user stops being
 * responsible for it.
 */
export const TaskReleaseDialog = ({
  open,
  pending,
  onConfirm,
  onClose,
}: TaskReleaseDialogProps) => (
  <ConfirmDialog
    open={open}
    title="Release this Task"
    message="Release this Task back to the available pool? You will no longer be responsible for it."
    confirmLabel="Release"
    pending={pending}
    onConfirm={onConfirm}
    onCancel={onClose}
  />
);
