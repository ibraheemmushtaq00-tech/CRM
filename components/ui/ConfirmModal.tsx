"use client";

import Modal from "@/components/Modal";
import Button from "@/components/ui/Button";

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "حذف",
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-violet-600 mb-6">{message}</p>
      <div className="flex gap-3">
        <Button
          variant="danger"
          className="flex-1"
          disabled={loading}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
        <Button variant="outline" onClick={onClose} disabled={loading}>
          إلغاء
        </Button>
      </div>
    </Modal>
  );
}
