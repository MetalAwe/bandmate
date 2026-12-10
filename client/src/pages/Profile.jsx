import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import ProfileCard from '../components/ProfileCard';

const Profile = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-full md:p-6">
      <div className="relative w-full max-w-sm">
        <ProfileCard user={user} isPreview={true} />
        
        <Link
          to="/setup"
          className="absolute top-4 right-4 min-h-11 inline-flex items-center gap-2 pl-3 pr-4 rounded-full bg-dark/80 text-white font-semibold text-sm border border-white/20 shadow-lg hover:bg-dark transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
          </svg>
          Edit profile
        </Link>
      </div>
      
      <p className="mt-6 text-gray-400 text-sm">
        This is how your profile appears to others.
      </p>
    </div>
  );
};

export default Profile;
