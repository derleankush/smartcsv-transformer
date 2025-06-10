
import React from 'react';
import { Link, useNavigate } from 'react-router-dom'; // Import useNavigate
import Topbar from '../components/layout/Topbar';
import Button from '../components/Button';
import { Icons } from '../constants'; 
import { useAppContext } from '../contexts/AppContext'; // Import useAppContext

const HomePage: React.FC = () => {
  const { state } = useAppContext(); // Get auth state
  const navigate = useNavigate(); // For navigation

  const handleGetStartedClick = () => {
    if (state.isAuthenticated) {
      navigate('/workspace');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Topbar isWorkspace={false} />
      <main className="flex-grow flex flex-col items-center justify-center text-center p-6 bg-brand-light-bg-deep dark:bg-brand-dark-bg-deep">
        <div className="max-w-2xl">
          <Icons.TableIcon className="w-24 h-24 text-brand-accent-light-theme dark:text-brand-accent mx-auto mb-6" />
          <h1 className="text-4xl sm:text-5xl font-extrabold text-brand-text-dark dark:text-brand-text-light mb-6">
            Upload & Transform <span className="text-brand-accent-light-theme dark:text-brand-accent">CSV Files</span> Instantly
          </h1>
          <p className="text-lg sm:text-xl text-brand-text-muted-light dark:text-brand-text-muted mb-10">
            SmartCSV Transformer empowers you to clean, reshape, and analyze your CSV data with an intuitive interface and AI-powered assistance.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-6">
            {/* Updated Button to use onClick handler */}
            <Button variant="primary" size="lg" rightIcon={<Icons.Sparkles className="w-5 h-5" />} onClick={handleGetStartedClick}>
              Get Started
            </Button>
            <Button variant="secondary" size="lg" onClick={() => alert("Documentation coming soon!")}>
              View Documentation
            </Button>
          </div>
        </div>
        
        <div className="mt-16 p-6 bg-brand-light-bg dark:bg-brand-dark-bg rounded-xl shadow-2xl max-w-3xl w-full border border-brand-light-border dark:border-brand-dark-border">
          <h2 className="text-2xl font-semibold text-brand-text-dark dark:text-brand-text-light mb-4">Key Features</h2>
          <div className="grid md:grid-cols-3 gap-6 text-left">
            <div className="p-4 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg border border-brand-light-border dark:border-brand-dark-border">
              <Icons.Upload className="w-8 h-8 text-brand-accent-light-theme dark:text-brand-accent mb-2" />
              <h3 className="font-semibold text-brand-text-dark dark:text-brand-text-light mb-1">Easy Upload</h3>
              <p className="text-sm text-brand-text-muted-light dark:text-brand-text-muted">Drag & drop or browse CSV files.</p>
            </div>
            <div className="p-4 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg border border-brand-light-border dark:border-brand-dark-border">
              <Icons.Column className="w-8 h-8 text-brand-accent-light-theme dark:text-brand-accent mb-2" />
              <h3 className="font-semibold text-brand-text-dark dark:text-brand-text-light mb-1">Powerful Transformations</h3>
              <p className="text-sm text-brand-text-muted-light dark:text-brand-text-muted">Rich set of tools for data manipulation.</p>
            </div>
            <div className="p-4 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg border border-brand-light-border dark:border-brand-dark-border">
              <Icons.Sparkles className="w-8 h-8 text-brand-accent-light-theme dark:text-brand-accent mb-2" />
              <h3 className="font-semibold text-brand-text-dark dark:text-brand-text-light mb-1">AI Assistant</h3>
              <p className="text-sm text-brand-text-muted-light dark:text-brand-text-muted">Transform data using natural language.</p>
            </div>
          </div>
        </div>
      </main>
      <footer className="text-center p-4 text-sm text-brand-text-muted-light dark:text-brand-text-muted border-t border-brand-light-border dark:border-brand-dark-border">
        © {new Date().getFullYear()} SmartCSV Transformer. All rights reserved.
      </footer>
    </div>
  );
};

export default HomePage;