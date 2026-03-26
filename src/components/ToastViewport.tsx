type Toast = {
  id: number;
  kind: "success" | "error" | "info";
  message: string;
};

type ToastViewportProps = {
  toasts: Toast[];
  onDismiss: (id: number) => void;
};

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="toast-viewport" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className={`toast toast--${toast.kind}`} key={toast.id}>
          <span>{toast.message}</span>
          <button type="button" className="icon-button" onClick={() => onDismiss(toast.id)} aria-label="Dismiss toast">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
