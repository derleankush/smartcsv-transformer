import React, { useRef, useEffect } from 'react';
import { NavigateFunction } from 'react-router-dom';
import { Icons } from '../constants';
import Button from './Button'; 
import { useAppContext } from '../contexts/AppContext';

interface ProfileDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenMyProfile: () => void;
  onOpenThemeSettings: () => void; 
  navigate: NavigateFunction; // For redirection on logout
}

const ProfileDropdown: React.FC<ProfileDropdownProps> = ({ 
  isOpen, 
  onClose, 
  onOpenMyProfile, 
  onOpenThemeSettings,
  navigate
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { state, dispatch } = useAppContext();
  const { currentUser } = state;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !currentUser) return null; // Don't render if not open or no current user

  const handleMenuItemClick = (action: () => void) => {
    action();
    onClose(); 
  };

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
    onClose(); // Close dropdown first
    navigate('/login'); // Then navigate
  };
  
  const menuButtonClass = "w-full flex items-center space-x-3 px-4 py-2.5 text-sm text-brand-text-dark dark:text-brand-text-light hover:bg-slate-200 dark:hover:bg-slate-700/50 focus:outline-none focus:bg-slate-200 dark:focus:bg-slate-700/50 transition-colors rounded-md";

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 mt-2 w-64 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg shadow-xl ring-1 ring-black ring-opacity-5 focus:outline-none z-[55] p-2"
      role="menu"
      aria-orientation="vertical"
      aria-labelledby="user-menu-button"
    >
      <div className="px-2 py-3 border-b border-brand-light-border dark:border-brand-dark-border mb-2">
        <div className="flex items-center space-x-3">
            <img className="h-10 w-10 rounded-full" src="https://picsum.photos/40/40" alt="User avatar" />
            <div>
                <p className="text-sm font-semibold text-brand-text-dark dark:text-brand-text-light">{currentUser.name}</p>
                <p className="text-xs text-brand-text-muted-light dark:text-brand-text-muted">{currentUser.email}</p>
            </div>
        </div>
      </div>
      
      <div className="space-y-1">
        <button onClick={() => handleMenuItemClick(onOpenMyProfile)} className={menuButtonClass} role="menuitem">
          <Icons.Profile className="w-5 h-5 text-brand-text-muted-light dark:text-brand-text-muted" />
          <span>My Profile</span>
        </button>

        <div className="px-4 pt-3 pb-1">
          <p className="text-xs font-semibold text-brand-text-muted-light dark:text-brand-text-muted uppercase tracking-wider">Settings</p>
        </div>
        
        <button onClick={() => handleMenuItemClick(() => alert('API Keys clicked'))} className={menuButtonClass} role="menuitem">
          <Icons.KeyIcon className="w-5 h-5 text-brand-text-muted-light dark:text-brand-text-muted" />
          <span>API Keys</span>
        </button>
        <button onClick={() => handleMenuItemClick(() => alert('Billing / Subscription clicked'))} className={menuButtonClass} role="menuitem">
          <Icons.CreditCardIcon className="w-5 h-5 text-brand-text-muted-light dark:text-brand-text-muted" />
          <span>Billing / Subscription</span>
        </button>
        <button onClick={() => handleMenuItemClick(() => alert('Change Password clicked'))} className={menuButtonClass} role="menuitem">
          <Icons.LockClosedIcon className="w-5 h-5 text-brand-text-muted-light dark:text-brand-text-muted" />
          <span>Change Password</span>
        </button>
        <button onClick={() => handleMenuItemClick(onOpenThemeSettings)} className={menuButtonClass} role="menuitem">
          <Icons.Settings className="w-5 h-5 text-brand-text-muted-light dark:text-brand-text-muted" />
          <span>Theme Settings</span>
        </button>
        
        <div className="pt-2"> 
            <div className="border-t border-brand-light-border dark:border-brand-dark-border my-1"></div>
        </div>

        <button onClick={() => handleMenuItemClick(() => alert('Help / Support clicked'))} className={menuButtonClass} role="menuitem">
          <Icons.Info className="w-5 h-5 text-brand-text-muted-light dark:text-brand-text-muted" />
          <span>Help / Support</span>
        </button>
        <button onClick={handleLogout} className={`${menuButtonClass} !text-red-600 dark:!text-red-400 hover:!bg-red-100 dark:hover:!bg-red-500/20`} role="menuitem">
          <Icons.Logout className="w-5 h-5" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );
};

export default ProfileDropdown;