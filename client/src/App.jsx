import React, { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ProfileSetup from './pages/ProfileSetup';
import { AppSkeleton } from './components/Skeleton';


// Phones get toasts at the bottom, above the tab bar and within thumb reach;
// larger screens keep them in the top-right corner, clear of the content.
const phoneQuery = '(max-width: 767px)';

const ResponsiveToaster = () => {
  const [isPhone, setIsPhone] = useState(() => window.matchMedia(phoneQuery).matches);

  useEffect(() => {
    const mq = window.matchMedia(phoneQuery);
    const onChange = (e) => setIsPhone(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <Toaster
      // Phones: top, just under the 3.5rem header, clear of the swipe
      // buttons and tab bar that live at the bottom.
      position={isPhone ? 'top-center' : 'top-right'}
      containerStyle={isPhone ? { top: 'calc(3.75rem + env(safe-area-inset-top))' } : undefined}
      toastOptions={{
        style: {
          background: '#201c19',
          color: '#f5f5f4',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          maxWidth: '24rem',
        },
      }}
    />
  );
};

// requireProfile: the main app needs a finished profile (an age is the one
// thing Discover can't do without), so unfinished ones go to setup first.
const PrivateRoute = ({ children, requireProfile = false }) => {
  const { user, loading } = useAuth();
  if (loading) return <AppSkeleton />;
  if (!user) return <Navigate to="/login" />;
  if (requireProfile && !user.age) return <Navigate to="/setup" replace />;
  return children;
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="min-h-dvh bg-dark text-white flex flex-col items-center justify-center text-center p-6">
          <p className="font-display uppercase text-3xl tracking-wide text-primary mb-6">Bandmate</p>
          <h1 className="text-5xl mb-3">That broke on our side</h1>
          <p className="text-gray-300 max-w-sm mb-6">Something on this page stopped working. Reloading usually fixes it, and nothing you saved is lost.</p>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs sm:max-w-none sm:w-auto">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-12 px-6 rounded-xl bg-primary text-ink font-bold hover:bg-primary-hover transition-colors"
            >
              Reload the page
            </button>
            <a href="/" className="min-h-12 px-6 inline-flex items-center justify-center rounded-xl border border-gray-500 font-bold hover:bg-white/5 transition-colors">
              Go to Discover
            </a>
          </div>
          {import.meta.env.DEV && this.state.error && (
            <pre className="mt-8 max-w-full text-left text-xs text-gray-400 bg-black/40 p-4 rounded-lg overflow-auto">{this.state.error.toString()}</pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ResponsiveToaster />
        <Router>
          <div className="min-h-screen bg-dark text-white">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route path="/setup" element={
                <PrivateRoute>
                  <ProfileSetup />
                </PrivateRoute>
              } />
              <Route path="/*" element={
                <PrivateRoute requireProfile>
                  <Dashboard />
                </PrivateRoute>
              } />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
