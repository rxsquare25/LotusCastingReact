import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: number;
  title?: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toasts: ToastItem[];
  showToast: (titleOrMessage: string, messageOrType?: string, typeOrDuration?: ToastType | number, duration?: number) => void;
  removeToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      titleOrMessage: string,
      messageOrType: string = 'info',
      typeOrDuration: ToastType | number = 'info',
      durationArg: number = 3500
    ) => {
      const validTypes: ToastType[] = ['success', 'error', 'info', 'warning'];
      let title: string | undefined;
      let message: string;
      let type: ToastType = 'info';
      let duration = durationArg;

      if (validTypes.includes(messageOrType as ToastType)) {
        message = titleOrMessage;
        type = messageOrType as ToastType;
        if (typeof typeOrDuration === 'number') duration = typeOrDuration;
      } else {
        title = titleOrMessage;
        message = messageOrType;
        if (typeof typeOrDuration === 'string' && validTypes.includes(typeOrDuration as ToastType)) {
          type = typeOrDuration as ToastType;
        } else if (typeof typeOrDuration === 'number') {
          duration = typeOrDuration;
          type = 'success';
        }
      }

      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [{ id, title, message, type }, ...prev].slice(0, 3));
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  useEffect(() => {
    (window as any).$toast = (msg: string, type: ToastType = 'info', duration = 3000) => {
      showToast(msg, type, duration);
    };
    return () => {
      delete (window as any).$toast;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] flex flex-col items-center gap-2 w-full max-w-md px-4 pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto p-4 rounded-lg shadow-lg border-l-4 flex items-center gap-3 animate-slide-down w-full ${
                toast.type === 'success'
                  ? 'bg-green-50 border-green-500 text-green-800'
                  : toast.type === 'error'
                  ? 'bg-red-50 border-red-500 text-red-800'
                  : toast.type === 'warning'
                  ? 'bg-yellow-50 border-yellow-500 text-yellow-800'
                  : 'bg-blue-50 border-blue-500 text-blue-800'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                  toast.type === 'success'
                    ? 'bg-green-100 text-green-600'
                    : toast.type === 'error'
                    ? 'bg-red-100 text-red-600'
                    : toast.type === 'warning'
                    ? 'bg-yellow-100 text-yellow-600'
                    : 'bg-blue-100 text-blue-600'
                }`}
              >
                <span className="text-sm font-bold">
                  {toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : toast.type === 'warning' ? '⚠' : 'ℹ'}
                </span>
              </div>
              <div className="flex-1 text-sm">
                {toast.title && <div className="font-semibold">{toast.title}</div>}
                <div className="font-medium whitespace-pre-line">{toast.message}</div>
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                aria-label="Close toast"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
