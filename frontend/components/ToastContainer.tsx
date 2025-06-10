import React from 'react';
import { useAppContext } from '../contexts/AppContext';
import Toast from './Toast';

const ToastContainer: React.FC = () => {
  const { state } = useAppContext();
  const { toastMessages } = state;

  if (!toastMessages || toastMessages.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-atomic="false" 
      className="fixed inset-x-0 top-0 flex flex-col items-center sm:items-end pt-6 px-4 sm:px-6 pointer-events-none z-[100]"
    >
      <div className="w-full max-w-sm space-y-3">
        {toastMessages.map((toast) => (
          <Toast key={toast.id} toast={toast} />
        ))}
      </div>
    </div>
  );
};

export default ToastContainer;
