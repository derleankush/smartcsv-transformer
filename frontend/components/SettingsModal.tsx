import React, { useState, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { Theme } from '../types';
import Button from './Button';
import { Icons } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { state: appState, dispatch } = useAppContext();
  const [selectedTheme, setSelectedTheme] = useState<Theme>(appState.theme);

  useEffect(() => {
    setSelectedTheme(appState.theme);
  }, [appState.theme, isOpen]);

  const handleSave = () => {
    dispatch({ type: 'SET_THEME', payload: selectedTheme });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-brand-light-bg-deep dark:bg-brand-dark-bg w-full max-w-md p-6 rounded-xl shadow-2xl border border-brand-light-border dark:border-brand-dark-border">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-brand-text-dark dark:text-brand-text-light">Settings</h2>
          <Button variant="ghost" onClick={onClose} className="!p-1.5" aria-label="Close settings modal">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-accent-light-theme dark:hover:text-brand-accent">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="text-md font-medium text-brand-text-dark dark:text-brand-text-light mb-2">Theme</h3>
            <div className="space-y-2 rounded-md bg-brand-light-panel dark:bg-brand-dark-panel p-3">
              {(Object.values(Theme) as Theme[]).map((themeOption) => (
                <label
                  key={themeOption}
                  htmlFor={`theme-${themeOption}`}
                  className={`flex items-center justify-between p-3 rounded-md cursor-pointer transition-colors
                                ${selectedTheme === themeOption ? 
                                    'bg-brand-accent-light-theme text-white dark:bg-brand-accent dark:text-slate-900' : 
                                    'hover:bg-slate-300 dark:hover:bg-slate-600 text-brand-text-dark dark:text-brand-text-light'}`}
                >
                  <span className="capitalize font-medium text-sm flex items-center">
                    {themeOption === Theme.Light && <Icons.Sun className="w-4 h-4 mr-2" />}
                    {themeOption === Theme.Dark && <Icons.Moon className="w-4 h-4 mr-2" />}
                    {themeOption === Theme.System && <Icons.Settings className="w-4 h-4 mr-2" />} 
                    {themeOption}
                  </span>
                  <input
                    type="radio"
                    id={`theme-${themeOption}`}
                    name="theme"
                    value={themeOption}
                    checked={selectedTheme === themeOption}
                    onChange={() => setSelectedTheme(themeOption)}
                    className={`form-radio h-4 w-4 
                                ${selectedTheme === themeOption ? 'text-white dark:text-slate-800' : 'text-brand-accent-light-theme dark:text-brand-accent'} 
                                bg-transparent focus:ring-brand-accent-light-theme dark:focus:ring-brand-accent focus:ring-offset-0 
                                border-slate-400 dark:border-slate-500 checked:border-transparent`}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end space-x-3">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave}>Save Changes</Button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;