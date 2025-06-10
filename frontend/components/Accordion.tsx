
import React, { useState, ReactNode } from 'react';
import { Icons } from '../constants';

interface AccordionItemProps {
  title: string;
  children: ReactNode;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
}

export const AccordionItem: React.FC<AccordionItemProps> = ({ title, children, icon, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const buttonBaseClasses = "flex items-center justify-between w-full p-3 font-medium text-left focus:outline-none transition-colors";
  const openClasses = "bg-brand-accent-light-theme text-white dark:bg-brand-accent dark:text-slate-900";
  const closedClasses = "text-brand-text-dark dark:text-brand-text-light hover:bg-slate-200 dark:hover:bg-slate-700";

  return (
    <div className="border-b border-brand-light-border dark:border-brand-dark-border">
      <h2>
        <button
          type="button"
          className={`${buttonBaseClasses} ${isOpen ? openClasses : closedClasses}`}
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
        >
          <div className="flex items-center space-x-2">
            {icon && 
              <span className={`w-5 h-5 ${isOpen ? 'text-white dark:text-slate-900' : 'text-brand-accent-light-theme dark:text-brand-accent'}`}>
                {icon}
              </span>
            }
            <span>{title}</span>
          </div>
          {isOpen ? <Icons.ChevronUp className="w-5 h-5" /> : <Icons.ChevronDown className="w-5 h-5" />}
        </button>
      </h2>
      {isOpen && (
        <div className="p-3 bg-brand-light-panel dark:bg-brand-dark-panel">
          {children}
        </div>
      )}
    </div>
  );
};

interface AccordionProps {
    children: ReactNode;
}

const Accordion: React.FC<AccordionProps> = ({ children }) => {
  return <div className="rounded-lg overflow-hidden border border-brand-light-border dark:border-brand-dark-border">{children}</div>;
};

export default Accordion;
