import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/motion/Toast';
import AppShell from './components/AppShell';

const Login           = lazy(() => import('./pages/Login'));
const Register        = lazy(() => import('./pages/Register'));
const WildGuardIntro  = lazy(() => import('./pages/WildGuardIntro'));
const Dashboard       = lazy(() => import('./pages/Dashboard'));
const Detect          = lazy(() => import('./pages/Detect'));
const EventHistory    = lazy(() => import('./pages/EventHistory'));
const Analytics       = lazy(() => import('./pages/Analytics'));
const Alerts          = lazy(() => import('./pages/Alerts'));
const Settings        = lazy(() => import('./pages/Settings'));
const ProfileSettings = lazy(() => import('./pages/ProfileSettings'));

function RouteLoading() {
  return (
    <div style={{ minHeight:'40vh', display:'grid', placeItems:'center', color:'var(--text-secondary)', fontFamily:"'Chakra Petch',sans-serif", fontSize:'0.82rem' }}>
      Loading...
    </div>
  );
}

class PageErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, message: '' }; }
  static getDerivedStateFromError(err) { return { hasError: true, message: err?.message || String(err) }; }
  render() {
    if (this.state.hasError) return (
      <div style={{ padding:'3rem 2rem', maxWidth:600, margin:'4rem auto', background:'var(--bg-card)', border:'1px solid var(--border-red)', borderRadius:10, textAlign:'center' }}>
        <h2 style={{ fontFamily:"'Chakra Petch',sans-serif", color:'var(--red-400)', marginBottom:'0.5rem' }}>Page Error</h2>
        <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', marginBottom:'1.5rem' }}>{this.state.message}</p>
        <button className="btn btn-secondary" onClick={() => this.setState({ hasError: false })}>Try Again</button>
      </div>
    );
    return this.props.children;
  }
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh', background:'var(--bg-primary)' }}>
      <div style={{ color:'var(--green-500)', fontFamily:"'Chakra Petch',sans-serif", fontSize:'1rem', letterSpacing:'0.1em' }}>Loading...</div>
    </div>
  );
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const location = useLocation();
  return (
    <AppShell>
      <PageErrorBoundary key={location.pathname}>
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/intro" element={<ProtectedRoute><WildGuardIntro /></ProtectedRoute>} />
            <Route path="/monitoring" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/detect" element={<ProtectedRoute><Detect /></ProtectedRoute>} />
            <Route path="/history" element={<ProtectedRoute><EventHistory /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfileSettings /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </PageErrorBoundary>
    </AppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
