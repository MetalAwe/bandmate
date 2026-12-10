import React, { useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';

const Settings = () => {
  const { user, refreshUser, logout } = useAuth();
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validation
    const allowedDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'proton.me', 'aol.com'];
    if (email && email !== user.email) {
        const domain = email.split('@')[1];
        if (!domain || !allowedDomains.includes(domain)) {
            toast.error(`Email provider not allowed. Please use a major provider (e.g., Gmail, Yahoo, Outlook).`);
            setLoading(false);
            return;
        }
    }

    if (newPassword) {
        if (newPassword.length < 7) {
            toast.error('New password must be at least 7 characters long');
            setLoading(false);
            return;
        }
        if (!/[0-9]/.test(newPassword)) {
            toast.error('New password must contain at least one number');
            setLoading(false);
            return;
        }
        if (!/[A-Z]/.test(newPassword)) {
            toast.error('New password must contain at least one uppercase letter');
            setLoading(false);
            return;
        }
    }

    try {
      await api.put('/users/account', {
        email,
        currentPassword,
        newPassword: newPassword || undefined // Only send if changed
      });
      
      await refreshUser();
      toast.success('Account settings updated!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (error) {
      console.error('Update failed', error);
      toast.error(error.response?.data?.error || 'Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto md:p-8">
      <h2 className="text-4xl mb-6 md:mb-8 text-white">Account Settings</h2>
      
      <div className="bg-dark-light p-5 sm:p-8 rounded-2xl border border-white/10 shadow-xl">
        <form onSubmit={handleUpdate} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-dark border border-gray-700 rounded-xl focus:ring-2 focus:ring-primary outline-none text-white transition-all"
              placeholder="your@email.com"
            />
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Change Password</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-dark border border-gray-700 rounded-xl focus:ring-2 focus:ring-primary outline-none text-white transition-all"
                  placeholder="Required to make changes"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-dark border border-gray-700 rounded-xl focus:ring-2 focus:ring-primary outline-none text-white transition-all"
                  placeholder="Leave blank to keep current"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-primary text-ink hover:bg-primary-hover rounded-xl font-bold text-lg transition-colors shadow-lg disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Changes'}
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
