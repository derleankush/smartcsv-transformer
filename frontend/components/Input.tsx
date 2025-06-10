
import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  Icon?: React.FC<React.SVGProps<SVGSVGElement>>;
}

const Input: React.FC<InputProps> = ({ label, id, error, Icon, className, ...props }) => {
  const baseClasses = "block w-full px-3 py-2 bg-white dark:bg-brand-dark-panel border border-brand-light-border dark:border-brand-dark-border rounded-md text-brand-text-dark dark:text-brand-text-light placeholder-brand-text-muted-light dark:placeholder-brand-text-muted focus:outline-none focus:ring-1 sm:text-sm";
  const focusClasses = "focus:ring-brand-accent-light-theme focus:border-brand-accent-light-theme dark:focus:ring-brand-accent dark:focus:border-brand-accent";
  const errorStateClasses = "border-red-500 dark:border-red-500 focus:ring-red-500 focus:border-red-500 dark:focus:ring-red-500 dark:focus:border-red-500";
  
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-1">
          {label}
        </label>
      )}
      <div className="relative rounded-md shadow-sm">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon className="h-5 w-5 text-brand-text-muted-light dark:text-brand-text-muted" aria-hidden="true" />
          </div>
        )}
        <input
          id={id}
          className={`${baseClasses} ${error ? errorStateClasses : focusClasses} ${Icon ? 'pl-10' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
};

export default Input;
