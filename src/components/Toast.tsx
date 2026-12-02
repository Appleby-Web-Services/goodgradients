// Lightweight toast system to replace sonner (~2KB vs ~40KB)
import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { Check, X } from './icons';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error';
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (message: string, type?: 'success' | 'error') => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  );
}

function ToastContainer() {
  const context = useContext(ToastContext);
  if (!context) return null;

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[10001] flex flex-col items-center gap-2"
      role="status"
      aria-live="polite"
    >
      {context.toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={context.removeToast} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), 3000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium animate-in slide-in-from-bottom-2 fade-in duration-150 ${
        toast.type === 'success'
          ? 'bg-foreground text-background'
          : 'bg-background text-foreground border-2 border-foreground'
      }`}
    >
      {toast.type === 'success' ? (
        <Check className="w-4 h-4" />
      ) : (
        <X className="w-4 h-4" />
      )}
      {toast.message}
    </div>
  );
}

// Singleton toast API for compatibility with sonner's toast()
let toastFn: ((message: string, type?: 'success' | 'error') => void) | null = null;

export function useToastRegister() {
  const context = useContext(ToastContext);
  useEffect(() => {
    if (context) {
      toastFn = context.addToast;
    }
    return () => {
      toastFn = null;
    };
  }, [context]);
}

// Export toast function matching sonner's API
export const toast = {
  success: (message: string) => toastFn?.(message, 'success'),
  error: (message: string) => toastFn?.(message, 'error'),
};
