'use client';

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within <ToastProvider>');
  }
  return ctx;
}

const ICONS: Record<ToastType, ReactNode> = {
  success: <CheckCircle2 className='h-4 w-4 text-green-500' />,
  error: <AlertCircle className='h-4 w-4 text-red-500' />,
  info: <Info className='h-4 w-4 text-gray-400' />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => remove(id), 4000);
    },
    [remove],
  );

  const value: ToastContextValue = {
    toast,
    success: (m) => toast(m, 'success'),
    error: (m) => toast(m, 'error'),
    info: (m) => toast(m, 'info'),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast viewport */}
      <div className='pointer-events-none fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm'>
        {toasts.map((t) => (
          <div
            key={t.id}
            role='status'
            className='animate-toast-in pointer-events-auto flex items-start gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-4 py-3 shadow-lg'
          >
            <span className='mt-0.5 shrink-0'>{ICONS[t.type]}</span>
            <p className='flex-1 text-sm text-gray-700 dark:text-gray-200 leading-snug'>
              {t.message}
            </p>
            <button
              onClick={() => remove(t.id)}
              className='shrink-0 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors'
              aria-label='Dismiss'
            >
              <X className='h-3.5 w-3.5' />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
