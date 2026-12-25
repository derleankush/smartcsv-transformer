
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppContext } from '../contexts/AppContext';
import Input from '../components/Input';
import Button from '../components/Button';
import { API_BASE_URL } from '../config';
import { Icons, APP_NAME } from '../constants';

const LoginPage: React.FC = () => {
  const { state, dispatch, addToast } = useAppContext();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (state.isAuthenticated) {
      navigate('/workspace', { replace: true });
    }
  }, [state.isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: { user: data.user, token: data.access_token },
        });
        addToast({ type: 'success', message: 'Logged in successfully!' });
        navigate('/workspace');
      } else {
        addToast({ type: 'error', message: data.detail || 'Login failed. Please check your credentials.' });
      }
    } catch (error) {
      console.error('Login error:', error);
      addToast({ type: 'error', message: 'An unexpected error occurred. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center p-4"
      style={{ background: 'linear-gradient(180deg,rgb(0,0,0) 16%,rgb(20,74,0) 100%)' }}
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center space-x-2">
            <Icons.TableIcon className="w-10 h-10 text-brand-accent-light-theme dark:text-brand-accent" />
            <span className="text-2xl font-bold text-brand-text-dark dark:text-brand-text-light">{APP_NAME}</span>
          </Link>
          <h2 className="mt-4 text-3xl font-extrabold text-brand-text-dark dark:text-brand-text-light">
            Sign in to your account
          </h2>
        </div>

        <form 
          onSubmit={handleSubmit} 
          className="bg-brand-light-bg dark:bg-brand-dark-bg shadow-2xl rounded-xl p-8 space-y-6 border border-brand-light-border dark:border-brand-dark-border"
        >
          <Input
            label="Email address"
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
          <Input
            label="Password"
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
          <Button type="submit" variant="primary" className="w-full" isLoading={isLoading} size="lg">
            Sign In
          </Button>
        </form>
        <p className="mt-8 text-center text-sm text-brand-text-muted-light dark:text-brand-text-muted">
          Don't have an account?{' '}
          <Link to="/signup" className="font-medium text-brand-accent-light-theme dark:text-brand-accent hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
