import React, { useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import Field from '../components/Field';
import PasswordRules from '../components/PasswordRules';
import { EMAIL_HINT, emailProblem, passwordProblem } from '../lib/accountRules';

const Settings = () => {
  const { user, refreshUser, logout } = useAuth();
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const validate = () => {
    const found = {};
    if (email.trim() !== (user?.email || '')) {
      const problem = emailProblem(email);
      if (problem) found.email = problem;
    }
    if (newPassword) {
      const problem = passwordProblem(newPassword);
      if (problem) found.newPassword = problem;
    }
    if (!currentPassword) found.currentPassword = 'Enter your current password to save changes.';
    return found;
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (loading) return;
    setFormError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }

    const form = e.currentTarget;
    setLoading(true);
    try {
      await api.put('/users/account', {
        email: email.trim(),
        currentPassword,
        newPassword: newPassword || undefined, // only sent when changing it
      });
      await refreshUser();
      toast.success('Account settings saved');
      setCurrentPassword('');
      setNewPassword('');
    } catch (error) {
      const data = error.response?.data;
      if (data?.field && data.error) {
        setErrors({ [data.field]: data.error });
        requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
        setLoading(false);
        return;
      }
      setFormError(
        data?.error ||
          (error.response ? "Those changes weren't saved. Check your current password and try again." : "Can't reach Bandmate right now. Check your connection and try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  const clearError = (field) => errors[field] && setErrors((prev) => ({ ...prev, [field]: undefined }));

  return (
    <div className="max-w-2xl mx-auto md:p-8">
      <h2 className="text-4xl mb-6 md:mb-8 text-white">Account Settings</h2>

      <div className="bg-dark-light p-5 sm:p-8 rounded-2xl border border-white/10 shadow-xl">
        {formError && (
          <div role="alert" className="mb-6 p-3 text-sm text-red-200 bg-red-500/10 border border-red-400/40 rounded-lg">
            {formError}
          </div>
        )}
        <form onSubmit={handleUpdate} className="space-y-6" noValidate>
          <Field
            label="Email address"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            error={errors.email}
            hint={EMAIL_HINT}
            onChange={(e) => { setEmail(e.target.value); clearError('email'); }}
            onBlur={() => { if (email.trim() && email.trim() !== (user?.email || '')) setErrors((prev) => ({ ...prev, email: emailProblem(email) })); }}
          />

          <fieldset className="pt-4 border-t border-white/10 space-y-4">
            <legend className="pt-4 text-lg font-semibold text-white">Change password</legend>
            <div>
              <Field
                label="New password"
                type="password"
                autoComplete="new-password"
                hint="Leave blank to keep your current password."
                value={newPassword}
                error={errors.newPassword}
                onChange={(e) => { setNewPassword(e.target.value); clearError('newPassword'); }}
              />
              {newPassword && <PasswordRules password={newPassword} />}
            </div>
          </fieldset>

          <div className="pt-4 border-t border-white/10">
            <Field
              label="Current password"
              type="password"
              autoComplete="current-password"
              hint="Enter it to save any change on this page."
              value={currentPassword}
              error={errors.currentPassword}
              onChange={(e) => { setCurrentPassword(e.target.value); clearError('currentPassword'); }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading || undefined}
            className="w-full min-h-12 py-4 bg-primary text-ink hover:bg-primary-hover rounded-xl font-bold text-lg transition-colors shadow-lg disabled:opacity-70 disabled:cursor-wait"
          >
            {loading ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </div>

      {/* On phones there is no sidebar, so logging out lives here */}
      <button
        type="button"
        onClick={logout}
        className="md:hidden mt-6 w-full min-h-12 px-4 py-3 rounded-xl border border-white/15 text-gray-200 font-semibold flex items-center justify-center gap-2 hover:bg-white/5 transition-colors"
      >
        <Icon name="logout" className="w-5 h-5" />
        Log out
      </button>
    </div>
  );
};

export default Settings;
