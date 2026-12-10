import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Field from '../components/Field';
import PasswordRules from '../components/PasswordRules';
import { EMAIL_HINT, emailProblem, passwordProblem } from '../lib/accountRules';

const validate = ({ username, email, password }) => {
  const errors = {};
  if (!username.trim()) errors.username = 'Pick a username.';
  else if (username.trim().length < 3) errors.username = 'Usernames need at least 3 characters.';

  const emailError = emailProblem(email);
  if (emailError) errors.email = emailError;
  const passwordError = passwordProblem(password);
  if (passwordError) errors.password = passwordError;
  return errors;
};

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  // Once a field has shown an error, re-check it as the person types.
  const recheck = (field, values) => {
    if (!errors[field]) return;
    setErrors((prev) => ({ ...prev, [field]: validate(values)[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    const found = validate({ username, email, password });
    setErrors(found);
    if (Object.keys(found).length) {
      // Move focus to the first field that needs attention.
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }

    const form = e.currentTarget;
    setSubmitting(true);
    try {
      await register(username.trim(), email.trim(), password);
      navigate('/setup');
    } catch (err) {
      const data = err.response?.data;
      if (data?.field && data.error) {
        // The server knows which field is wrong: show the message there.
        setErrors({ [data.field]: data.error });
        requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
      } else {
        setFormError(
          data?.error ||
            (err.response ? "Your account wasn't created. Try again in a moment." : "Can't reach Bandmate right now. Check your connection and try again.")
        );
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-dvh bg-dark p-4">
      <div className="w-full max-w-md p-6 sm:p-8 space-y-6 bg-dark-light rounded-2xl shadow-xl border border-white/10">
        <h1 className="text-6xl text-center text-primary">
          Bandmate
        </h1>
        <h2 className="text-xl text-center text-gray-300 font-sans normal-case tracking-normal">Create your account</h2>

        {formError && (
          <div role="alert" className="p-3 text-sm text-red-200 bg-red-500/10 border border-red-400/40 rounded-lg">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field
            label="Username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            value={username}
            error={errors.username}
            onChange={(e) => { setUsername(e.target.value); recheck('username', { username: e.target.value, email, password }); }}
          />
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            error={errors.email}
            hint={EMAIL_HINT}
            onChange={(e) => { setEmail(e.target.value); recheck('email', { username, email: e.target.value, password }); }}
            onBlur={() => { if (email.trim()) setErrors((prev) => ({ ...prev, email: emailProblem(email) })); }}
          />
          <div>
            <Field
              label="Password"
              type="password"
              autoComplete="new-password"
              value={password}
              error={errors.password}
              onChange={(e) => { setPassword(e.target.value); recheck('password', { username, email, password: e.target.value }); }}
            />
            <PasswordRules password={password} />
          </div>
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting || undefined}
            className="w-full min-h-12 py-3 font-bold bg-primary text-ink hover:bg-primary-hover rounded-lg transition-colors disabled:opacity-70 disabled:cursor-wait"
          >
            {submitting ? 'Creating your account…' : 'Sign up'}
          </button>
        </form>

        <p className="text-center text-gray-400">
          Already have an account?{' '}
          <Link to="/login" className="inline-block py-3 -my-3 px-1 text-primary hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
