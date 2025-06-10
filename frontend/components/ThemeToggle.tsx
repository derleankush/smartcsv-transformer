
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { Theme } from '../types';
import { Icons } from '../constants';
import Button from './Button';

const ThemeToggle: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [isEffectivelyDark, setIsEffectivelyDark] = useState<boolean>(() => {
    // Initial check for effective theme
    if (state.theme === Theme.System) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return state.theme === Theme.Dark;
  });

  useEffect(() => {
    const updateEffectiveTheme = () => {
      setIsEffectivelyDark(document.documentElement.classList.contains('dark'));
    };

    // Update based on initial state.theme change or if System preference changes externally
    updateEffectiveTheme(); 

    // Observe changes to the class attribute of documentElement for real-time icon updates
    const observer = new MutationObserver(mutationsList => {
        for (const mutation of mutationsList) {
            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                updateEffectiveTheme();
            }
        }
    });
    observer.observe(document.documentElement, { attributes: true });

    return () => observer.disconnect();
  }, [state.theme]); // Re-run if state.theme changes (e.g. from modal)


  const toggleTheme = () => {
    // This toggle always switches between explicit Light and Dark, overriding System if it was set.
    const newTheme = isEffectivelyDark ? Theme.Light : Theme.Dark;
    dispatch({ type: 'SET_THEME', payload: newTheme });
  };

  return (
    <Button
      variant="ghost"
      onClick={toggleTheme}
      aria-label={isEffectivelyDark ? "Switch to light theme" : "Switch to dark theme"}
      className="p-2 rounded-full"
    >
      {isEffectivelyDark ? (
        <Icons.Sun className="w-5 h-5 text-brand-text-muted dark:hover:text-brand-accent hover:text-brand-accent-light-theme" />
      ) : (
        <Icons.Moon className="w-5 h-5 text-brand-text-muted dark:hover:text-brand-accent hover:text-brand-accent-light-theme" />
      )}
    </Button>
  );
};

export default ThemeToggle;
