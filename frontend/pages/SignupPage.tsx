
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppContext } from '../contexts/AppContext';
import Input from '../components/Input';
import Button from '../components/Button';
import { API_BASE_URL } from '../config';
import { Icons, APP_NAME } from '../constants';

const SignupPage: React.FC = () => {
  const { state, dispatch, addToast } = useAppContext();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (state.isAuthenticated) {
      navigate('/workspace', { replace: true });
    }
  }, [state.isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      addToast({ type: 'error', message: "Passwords don't match." });
      return;
    }
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (response.status === 201) {
        // dispatch({ type: 'SIGNUP_SUCCESS' }); // No specific state change for signup success, user goes to login
        addToast({ type: 'success', message: 'Account created successfully! Please log in.' });
        navigate('/login');
      } else {
        addToast({ type: 'error', message: data.detail || 'Signup failed. Please try again.' });
      }
    } catch (error) {
      console.error('Signup error:', error);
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
            Create your account
          </h2>
        </div>

        <form 
          onSubmit={handleSubmit} 
          className="bg-brand-light-bg dark:bg-brand-dark-bg shadow-2xl rounded-xl p-8 space-y-6 border border-brand-light-border dark:border-brand-dark-border"
        >
          <Input
            label="Full Name"
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name"
            autoComplete="name"
            required
          />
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
            autoComplete="new-password"
            required
            minLength={6}
          />
           <Input
            label="Confirm Password"
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            required
            minLength={6}
          />
          <Button type="submit" variant="primary" className="w-full" isLoading={isLoading} size="lg">
            Create Account
          </Button>
        </form>
        <p className="mt-8 text-center text-sm text-brand-text-muted-light dark:text-brand-text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-accent-light-theme dark:text-brand-accent hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default SignupPage;
