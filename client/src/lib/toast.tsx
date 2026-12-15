import { toast as sonnerToast } from 'sonner';

/**
 * App notifications (wraps sonner). Successes hide by themselves; errors stay
 * until the user closes them, so a failure is never missed.
 */
interface ToastOptions {
  /** A second, quieter line. */
  description?: string;
  /** One button inside the toast, e.g. Undo or Retry. */
  action?: { label: string; onClick: () => void };
}

export const toast = {
  success: (message: string, options?: ToastOptions) => {
    sonnerToast.success(message, options);
  },

  error: (message: string, options?: ToastOptions) => {
    sonnerToast.error(message, { duration: Infinity, ...options });
  },

  info: (message: string, options?: ToastOptions) => {
    sonnerToast.info(message, options);
  },

  warning: (message: string, options?: ToastOptions) => {
    sonnerToast.warning(message, { duration: 8000, ...options });
  },

  loading: (message: string) => sonnerToast.loading(message),

  dismiss: (toastId?: string | number) => {
    sonnerToast.dismiss(toastId);
  },
};
