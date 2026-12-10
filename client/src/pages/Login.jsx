import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Field from '../components/Field';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      const status = err.response?.status;
      setError(
        err.response?.data?.error ||
          (status ? "That email and password don't match an account." : "Can't reach Bandmate right now. Check your connection and try again.")
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-dvh bg-dark p-4">
      <div className="w-full max-w-md p-6 sm:p-8 space-y-6 bg-dark-light rounded-2xl shadow-xl border border-white/10">
        <h1 className="text-6xl text-center text-primary">
          Bandmate
        </h1>
        <h2 className="text-xl text-center text-gray-300 font-sans normal-case tracking-normal">Welcome back</h2>

        {error && (
          <div role="alert" className="p-3 text-sm text-red-200 bg-red-500/10 border border-red-400/40 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Field
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting || undefined}
            className="w-full min-h-12 py-3 font-bold bg-primary text-ink hover:bg-primary-hover rounded-lg transition-colors disabled:opacity-70 disabled:cursor-wait"
          >
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="text-center text-gray-400">
          Don't have an account?{' '}
          <Link to="/register" className="inline-block py-3 -my-3 px-1 text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
