import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Common Components
import Navbar from './components/Common/Navbar';

// Auth Pages
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';

// Dashboards
import CitizenDashboard from './pages/Citizen/CitizenDashboard';
import VolunteerDashboard from './pages/Volunteer/VolunteerDashboard';
import AdminDashboard from './pages/Admin/AdminDashboard';

// Sub Pages
import ManageShelters from './pages/Admin/ManageShelters';
import ActiveRescues from './pages/Volunteer/ActiveRescues';

// Higher Order Component to secure routes by role
const PrivateRoute = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center text-slate-500 text-sm">
        Authenticating session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Route director for root path "/"
const DashboardDirector = () => {
  const { role } = useAuth();
  
  if (role === 'ADMIN') {
    return <AdminDashboard />;
  }
  if (role === 'VOLUNTEER') {
    return <VolunteerDashboard />;
  }
  return <CitizenDashboard />;
};

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col font-sans">
            <Navbar />
            <div className="flex-1 w-full max-w-7xl mx-auto">
              <Routes>
                {/* Public Auth Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Secured Dashboard Routes */}
                <Route 
                  path="/" 
                  element={
                    <PrivateRoute>
                      <DashboardDirector />
                    </PrivateRoute>
                  } 
                />

                {/* Securing Citizen Hub paths */}
                <Route 
                  path="/ai-chatbot" 
                  element={
                    <PrivateRoute allowedRoles={['CITIZEN']}>
                      <CitizenDashboard />
                    </PrivateRoute>
                  } 
                />
                <Route 
                  path="/missing-persons" 
                  element={
                    <PrivateRoute allowedRoles={['CITIZEN']}>
                      <CitizenDashboard />
                    </PrivateRoute>
                  } 
                />

                {/* Securing Volunteer paths */}
                <Route 
                  path="/active-rescues" 
                  element={
                    <PrivateRoute allowedRoles={['VOLUNTEER']}>
                      <ActiveRescues />
                    </PrivateRoute>
                  } 
                />

                {/* Securing Admin paths */}
                <Route 
                  path="/manage-shelters" 
                  element={
                    <PrivateRoute allowedRoles={['ADMIN']}>
                      <ManageShelters />
                    </PrivateRoute>
                  } 
                />

                {/* Catch-all redirect to index */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </div>
        </SocketProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;
