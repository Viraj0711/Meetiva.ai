import React from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { selectToasts } from '@/store/selectors/uiSelectors';
import { removeToast } from '@/store/slices/uiSlice';
import ToastContainer from '@/components/ui/ToastContainer';
import type { ToastProps } from '@/components/ui/Toast';

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const toasts = useAppSelector(selectToasts);
  const dispatch = useAppDispatch();

  const onClose = (id: string) => {
    dispatch(removeToast(id));
  };

  // Convert shared Toast type to UI ToastProps
  const uiToasts: ToastProps[] = toasts.map((toast) => ({
    id: toast.id,
    title: toast.type === 'success' ? 'Success' : toast.type === 'error' ? 'Error' : toast.type === 'warning' ? 'Warning' : 'Info',
    description: toast.message,
    type: toast.type === 'error' ? 'destructive' : toast.type,
    duration: toast.duration ?? 5000,
    onClose,
  }));

  return (
    <>
      {children}
      <ToastContainer toasts={uiToasts} onClose={onClose} />
    </>
  );
};