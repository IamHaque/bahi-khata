import { toast } from "sonner";
import { OFFLINE_MESSAGE } from "@/lib/AppError";

interface ToastAction {
  label: string;
  onClick: () => void;
}

export function toastSuccess(message: string, action?: ToastAction) {
  toast.success(message, action ? { action } : undefined);
}

/** A failed change: the offline text when nothing was sent, else the fallback. */
export function toastError(action: string, error?: unknown) {
  const offline = error instanceof Error && error.message === OFFLINE_MESSAGE;
  toast.error(offline ? OFFLINE_MESSAGE : `Could not ${action}. Try again.`);
}

export function toastPromise<T>(
  promise: Promise<T>,
  messages: { loading: string; success: string; error: string },
) {
  return toast.promise(promise, messages);
}
