import React from 'react';
import { ToastMessage, ToastType } from '../types';
import { Icons } from '../constants';
import { useAppContext } from '../contexts/AppContext';

interface ToastProps {
  toast: ToastMessage;
}

const Toast: React.FC<ToastProps> = ({ toast }) => {
  const { dispatch } = useAppContext();

  const handleClose = () => {
    dispatch({ type: 'REMOVE_TOAST', payload: toast.id });
  };

  let bgColor = 'bg-blue-500 dark:bg-blue-600'; // Default for info
  let textColor = 'text-white';
  let iconType: React.FC<React.SVGProps<SVGSVGElement>> = Icons.Info;

  switch (toast.type) {
    case 'success':
      bgColor = 'bg-green-500 dark:bg-green-600';
      iconType = Icons.Sparkles; // Using Sparkles for success as a checkmark isn't in constants
      break;
    case 'error':
      bgColor = 'bg-red-500 dark:bg-red-600';
      iconType = Icons.Info; // Could add a specific error icon to constants later
      break;
    case 'warning':
      bgColor = 'bg-yellow-500 dark:bg-yellow-600';
      textColor = 'text-slate-800'; // Better contrast for yellow
      iconType = Icons.Info; // Could add a specific warning icon
      break;
    case 'info':
      // Default already set
      break;
  }

  const IconComponent = iconType;

  return (
    <div 
      className={`max-w-sm w-full ${bgColor} ${textColor} shadow-lg rounded-lg pointer-events-auto ring-1 ring-black ring-opacity-5 overflow-hidden transition-all duration-300 ease-in-out`}
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <IconComponent className={`w-6 h-6 ${textColor}`} />
          </div>
          <div className="ml-3 w-0 flex-1 pt-0.5">
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
          <div className="ml-4 flex-shrink-0 flex">
            <button
              onClick={handleClose}
              className={`inline-flex rounded-md p-1 hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-transparent ${
                toast.type === 'warning' ? 'focus:ring-slate-700' : 'focus:ring-white'
              } `}
            >
              <span className="sr-only">Close</span>
              <Icons.CloseIcon className={`h-5 w-5 ${textColor}`} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Toast;
