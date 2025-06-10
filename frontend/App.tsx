
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import WorkspacePage from './pages/WorkspacePage';
import LoginPage from './pages/LoginPage'; // New
import SignupPage from './pages/SignupPage'; // New
import ProtectedRoute from './components/ProtectedRoute'; // New
import { useAppContext } from './contexts/AppContext';
import { Theme } from './types';
import ToastContainer from './components/ToastContainer';

// Declare Chart and tailwind as global variables if they are expected to be available globally
declare var Chart: any;
declare var tailwind: any;

const App: React.FC = () => {
  const { state } = useAppContext();
  const { isAuthenticated } = state;

  React.useEffect(() => {
    const applyThemePreference = (themeToApply: Theme) => {
      if (themeToApply === Theme.Dark) {
        document.documentElement.classList.add('dark');
      } else { // Light or any other case implies light for the class
        document.documentElement.classList.remove('dark');
      }
      
      if (typeof Chart !== 'undefined' && Chart.defaults && typeof tailwind !== 'undefined' && tailwind?.config?.theme?.extend?.colors) {
          const colors = tailwind.config.theme.extend.colors;
          const isDark = document.documentElement.classList.contains('dark');
          
          const defaultTextColor = isDark ? colors['brand-text-light'] : colors['brand-text-dark'];
          const defaultBorderColor = isDark ? colors['brand-dark-border'] : colors['brand-light-border'];
          const defaultPanelBg = isDark ? colors['brand-dark-panel'] : colors['brand-light-panel'];

          Chart.defaults.color = defaultTextColor || (isDark ? '#E2E8F0' : '#1E293B');
          Chart.defaults.borderColor = defaultBorderColor || (isDark ? '#475569' : '#CBD5E1');
          if (Chart.defaults.scale?.grid) {
            Chart.defaults.scale.grid.color = defaultBorderColor || (isDark ? '#475569' : '#CBD5E1');
          }
          if (Chart.defaults.scale?.ticks) {
            Chart.defaults.scale.ticks.color = defaultTextColor || (isDark ? '#E2E8F0' : '#1E293B');
          }
          if (Chart.defaults.plugins?.legend?.labels) {
            Chart.defaults.plugins.legend.labels.color = defaultTextColor || (isDark ? '#E2E8F0' : '#1E293B');
          }
          if (Chart.defaults.plugins?.tooltip) {
            Chart.defaults.plugins.tooltip.backgroundColor = defaultPanelBg || (isDark ? '#334155' : '#E2E8F0');
            Chart.defaults.plugins.tooltip.titleColor = defaultTextColor || (isDark ? '#E2E8F0' : '#1E293B');
            Chart.defaults.plugins.tooltip.bodyColor = defaultTextColor || (isDark ? '#E2E8F0' : '#1E293B');
          }
          
          Object.values(Chart.instances).forEach((chart: any) => {
            if (chart) {
                chart.update();
            }
          });
      }
    };

    if (state.theme === Theme.System) {
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)');
      applyThemePreference(systemPrefersDark.matches ? Theme.Dark : Theme.Light);

      const handleChange = (e: MediaQueryListEvent) => {
        applyThemePreference(e.matches ? Theme.Dark : Theme.Light);
      };
      systemPrefersDark.addEventListener('change', handleChange);
      return () => systemPrefersDark.removeEventListener('change', handleChange);
    } else {
      applyThemePreference(state.theme);
    }
  }, [state.theme]);

  return (
    <HashRouter>
      <div className="min-h-screen bg-brand-light-bg-deep dark:bg-brand-dark-bg-deep text-brand-text-dark dark:text-brand-text-light font-sans">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route 
            path="/login" 
            element={isAuthenticated ? <Navigate to="/workspace" replace /> : <LoginPage />} 
          />
          <Route 
            path="/signup" 
            element={isAuthenticated ? <Navigate to="/workspace" replace /> : <SignupPage />} 
          />
          <Route 
            path="/workspace" 
            element={
              <ProtectedRoute>
                <WorkspacePage />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </div>
    </HashRouter>
  );
};

export default App;