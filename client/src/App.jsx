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
      position={isPhone ? 'bottom-center' : 'top-right'}
      containerStyle={isPhone ? { bottom: 'calc(4.5rem + env(safe-area-inset-bottom))' } : undefined}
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
        <div className="p-8 text-white bg-red-900/50 min-h-screen">
          <h1 className="text-4xl mb-4">Something went wrong.</h1>
          <pre className="bg-black/50 p-4 rounded overflow-auto">
            {this.state.error && this.state.error.toString()}
          </pre>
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
