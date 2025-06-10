import React from 'react';
import Button from './Button';
import { Icons } from '../constants';
import { useAppContext } from '../contexts/AppContext';

interface MyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MyProfileModal: React.FC<MyProfileModalProps> = ({ isOpen, onClose }) => {
  const { state } = useAppContext();
  const { currentUser } = state;

  if (!isOpen) return null;

  // Use current user from context or fallback to placeholders if somehow not available
  const userName = currentUser?.name || "User Name";
  const userEmail = currentUser?.email || "user@example.com";
  
  // Static placeholders for now
  const subscriptionPlan = "Premium Plan";
  const renewalDate = "December 31, 2024";
  const avatarUrl = "https://picsum.photos/128/128"; // Placeholder avatar

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-brand-light-bg-deep dark:bg-brand-dark-bg w-full max-w-lg p-6 rounded-xl shadow-2xl border border-brand-light-border dark:border-brand-dark-border">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-brand-text-dark dark:text-brand-text-light">My Profile</h2>
          <Button variant="ghost" onClick={onClose} className="!p-1.5" aria-label="Close profile modal">
            <Icons.CloseIcon className="w-6 h-6 text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-accent-light-theme dark:hover:text-brand-accent" />
          </Button>
        </div>

        <div className="text-center mb-6">
          <img src={avatarUrl} alt="User Avatar" className="w-24 h-24 rounded-full mx-auto mb-4 border-2 border-brand-accent-light-theme dark:border-brand-accent" />
          <h3 className="text-2xl font-bold text-brand-text-dark dark:text-brand-text-light">{userName}</h3>
          <p className="text-md text-brand-text-muted-light dark:text-brand-text-muted">{userEmail}</p>
        </div>

        <div className="space-y-4 mb-8">
          <div className="bg-brand-light-panel dark:bg-brand-dark-panel p-4 rounded-lg">
            <h4 className="text-sm font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-1">Subscription</h4>
            <p className="text-lg font-semibold text-brand-text-dark dark:text-brand-text-light">{subscriptionPlan}</p>
          </div>
          <div className="bg-brand-light-panel dark:bg-brand-dark-panel p-4 rounded-lg">
            <h4 className="text-sm font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-1">Renews on</h4>
            <p className="text-lg text-brand-text-dark dark:text-brand-text-light">{renewalDate}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={() => alert('Manage Subscription clicked!')}>
            Manage Subscription
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MyProfileModal;