
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_NAME, Icons } from '../../constants';
import ThemeToggle from '../ThemeToggle';
import Button from '../Button';
import { useAppContext } from '../../contexts/AppContext';
import ProfileDropdown from '../ProfileDropdown'; 
import MyProfileModal from '../MyProfileModal'; 
import SettingsModal from '../SettingsModal'; 

interface TopbarProps {
  onUploadClick?: () => void;
  onSaveSession?: () => void;
  onExportCSV?: () => void;
  onLoadSession?: () => void;
  isWorkspace: boolean;
  onToggleLeftSidebar?: () => void; 
}

const Topbar: React.FC<TopbarProps> = ({ 
  onUploadClick, 
  onSaveSession, 
  onExportCSV, 
  onLoadSession, 
  isWorkspace,
  onToggleLeftSidebar 
}) => {
  const { dispatch, state } = useAppContext();
  const navigate = useNavigate();
  const { isAuthenticated, currentUser } = state;

  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isMyProfileModalOpen, setIsMyProfileModalOpen] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false); 
  const profileRef = useRef<HTMLDivElement>(null);

  const handleUndo = () => {
    dispatch({ type: 'UNDO_TRANSFORMATION' });
  };

  const handleRedo = () => {
    dispatch({ type: 'REDO_TRANSFORMATION' });
  };
  
  const canUndo = state.currentStep >= 0;
  const canRedo = state.currentStep < state.transformations.length - 1;

  const toggleProfileDropdown = () => setIsProfileDropdownOpen(prev => !prev);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
    };
    if (isProfileDropdownOpen) { // Only add listener if dropdown is open
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileDropdownOpen]);

  return (
    <>
      <header className="bg-brand-light-bg dark:bg-brand-dark-bg sticky top-0 z-[52] shadow-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2 sm:space-x-3">
            {isWorkspace && onToggleLeftSidebar && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onToggleLeftSidebar} 
                className="md:hidden !p-2 mr-1" 
                aria-label="Toggle sidebar"
              >
                <Icons.MenuIcon className="w-6 h-6 text-brand-text-dark dark:text-brand-text-light hover:text-brand-accent-light-theme dark:hover:text-brand-accent" />
              </Button>
            )}
             <Link to="/" className="flex items-center space-x-2">
              <Icons.TableIcon className="w-7 h-7 text-brand-accent-light-theme dark:text-brand-accent" />
              <span className="text-lg font-bold text-brand-text-dark dark:text-brand-text-light hidden sm:inline">{APP_NAME}</span>
            </Link>
          </div>
          
          <div className="flex items-center space-x-1 sm:space-x-2">
            {isWorkspace && isAuthenticated && ( // Only show workspace buttons if authenticated
              <>
                <Button variant="secondary" size="sm" onClick={onUploadClick} leftIcon={<Icons.Upload className="w-4 h-4 hidden sm:inline"/>} className="!px-2 sm:!px-3">
                  <span className="sm:inline hidden">Upload</span>
                  <span className="sm:hidden"><Icons.Upload className="w-4 h-4"/></span>
                </Button>
                <Button variant="secondary" size="sm" onClick={onLoadSession} leftIcon={<Icons.Dashboard className="w-4 h-4 hidden sm:inline"/>} className="!px-2 sm:!px-3">
                   <span className="sm:inline hidden">Load</span>
                   <span className="sm:hidden"><Icons.Dashboard className="w-4 h-4"/></span>
                </Button>
                <Button variant="secondary" size="sm" onClick={onSaveSession} leftIcon={<Icons.Save className="w-4 h-4 hidden sm:inline"/>} className="!px-2 sm:!px-3">
                   <span className="sm:inline hidden">Save</span>
                   <span className="sm:hidden"><Icons.Save className="w-4 h-4"/></span>
                </Button>
                 <Button variant="secondary" size="sm" onClick={onExportCSV} leftIcon={<Icons.Export className="w-4 h-4 hidden sm:inline"/>} className="!px-2 sm:!px-3">
                   <span className="sm:inline hidden">Export</span>
                   <span className="sm:hidden"><Icons.Export className="w-4 h-4"/></span>
                </Button>
                <div className="h-6 border-l border-slate-300 dark:border-slate-500 mx-1 sm:mx-2"></div>
                <Button variant="ghost" size="sm" onClick={handleUndo} disabled={!canUndo} aria-label="Undo" className="!p-1.5 sm:!p-2">
                  <Icons.Undo className={`w-5 h-5 ${canUndo ? 'text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-text-dark dark:hover:text-brand-text-light' : 'text-slate-400 dark:text-slate-500'}`} />
                </Button>
                <Button variant="ghost" size="sm" onClick={handleRedo} disabled={!canRedo} aria-label="Redo" className="!p-1.5 sm:!p-2">
                  <Icons.Redo className={`w-5 h-5 ${canRedo ? 'text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-text-dark dark:hover:text-brand-text-light' : 'text-slate-400 dark:text-slate-500'}`} />
                </Button>
              </>
            )}
            <ThemeToggle />
            {isAuthenticated && currentUser ? (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  className="flex items-center space-x-2 ml-2 p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-brand-accent/50 dark:focus:ring-brand-accent/50 focus:ring-offset-1 dark:focus:ring-offset-transparent"
                  onClick={toggleProfileDropdown}
                  aria-haspopup="true"
                  aria-expanded={isProfileDropdownOpen}
                >
                  <img src="https://picsum.photos/32/32" alt="User" className="w-8 h-8 rounded-full" />
                  <span className="text-sm text-brand-text-dark dark:text-brand-text-light hidden md:inline">{currentUser.name}</span>
                  <Icons.ChevronDown className={`w-4 h-4 text-brand-text-dark dark:text-brand-text-light hidden md:inline transform transition-transform ${isProfileDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                {isProfileDropdownOpen && (
                  <ProfileDropdown
                    isOpen={isProfileDropdownOpen}
                    onClose={() => setIsProfileDropdownOpen(false)}
                    onOpenMyProfile={() => { setIsMyProfileModalOpen(true); setIsProfileDropdownOpen(false); }}
                    onOpenThemeSettings={() => { setShowSettingsModal(true); setIsProfileDropdownOpen(false);}}
                    navigate={navigate} // Pass navigate for logout redirection
                  />
                )}
              </div>
            ) : (
              !isWorkspace && ( // Only show login on non-workspace pages if not authenticated
                 <Button variant="primary" size="sm" onClick={() => navigate('/login')} className="ml-2">
                    Login
                 </Button>
              )
            )}
          </div>
        </div>
      </header>
      {isAuthenticated && currentUser && <MyProfileModal isOpen={isMyProfileModalOpen} onClose={() => setIsMyProfileModalOpen(false)} />}
      <SettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} />
    </>
  );
};

export default Topbar;