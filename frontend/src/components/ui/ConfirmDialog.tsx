import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useRef } from "react";
import { AlertTriangle } from "lucide-react";
interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const isDanger = variant === "danger";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      role="alertdialog"
      labelledBy="confirm-dialog-title"
      describedBy="confirm-dialog-message"
      className="max-w-md space-y-4"
      closeOnBackdrop
      initialFocusRef={cancelButtonRef}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isDanger
              ? "bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400"
              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2
            id="confirm-dialog-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {title}
          </h2>
          <p
            id="confirm-dialog-message"
            className="text-sm text-slate-600 dark:text-slate-300"
          >
            {message}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button ref={cancelButtonRef} variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button
          variant={isDanger ? "dangerSolid" : "submit"}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
