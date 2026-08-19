import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Bell, LogOut, Menu, X, ShieldAlert, User, Compass } from 'lucide-react';

const Navbar = () => {
  const { user, role, logout } = useAuth();
  const { notifications, clearNotification } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const citizenLinks = [
    { name: 'Dashboard', path: '/' },
    { name: 'AI Assistant', path: '/ai-chatbot' },
    { name: 'Report Missing', path: '/missing-persons' },
  ];

  const volunteerLinks = [
    { name: 'Volunteer Portal', path: '/' },
    { name: 'Active Rescues', path: '/active-rescues' },
  ];

  const adminLinks = [
    { name: 'Command Center', path: '/' },
    { name: 'Manage Shelters', path: '/manage-shelters' },
  ];

  const getLinks = () => {
    if (role === 'ADMIN') return adminLinks;
    if (role === 'VOLUNTEER') return volunteerLinks;
    return citizenLinks;
  };

  return (
    <nav className="sticky top-0 z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-slate-800 px-4 py-3 sm:px-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 text-white font-extrabold text-lg sm:text-xl tracking-tight">
          <ShieldAlert className="h-6 w-6 text-red-500 animate-pulse" />
          <span className="bg-gradient-to-r from-red-400 via-orange-400 to-amber-300 bg-clip-text text-transparent">
            DisasterAlert
          </span>
        </Link>

        {/* Desktop Links */}
        {user && (
          <div className="hidden md:flex items-center gap-6">
            {getLinks().map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="text-slate-300 hover:text-white transition-colors text-sm font-semibold tracking-wide"
              >
                {link.name}
              </Link>
            ))}
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 text-slate-400 hover:text-white transition-colors relative"
                >
                  <Bell className="h-5 w-5" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 rounded-full animate-ping" />
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-2 z-50">
                    <div className="px-4 py-2 border-b border-slate-800 flex justify-between items-center">
                      <span className="text-white font-bold text-sm">Alert Notifications</span>
                      {notifications.length > 0 && (
                        <span className="bg-red-500/20 text-red-400 text-xs px-2 py-0.5 rounded-full font-bold">
                          {notifications.length} New
                        </span>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-slate-500 text-center text-sm">
                          No active emergency notifications.
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div key={notif.id} className="p-3 border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors flex justify-between items-start gap-2">
                            <div>
                              <h4 className={`text-xs font-extrabold ${notif.type === 'ALERT' || notif.type === 'SOS' ? 'text-red-400' : 'text-emerald-400'}`}>
                                {notif.title}
                              </h4>
                              <p className="text-slate-300 text-xs mt-1 leading-relaxed">{notif.message}</p>
                              <span className="text-[10px] text-slate-500 block mt-2">{notif.time}</span>
                            </div>
                            <button
                              onClick={() => clearNotification(notif.id)}
                              className="text-slate-500 hover:text-slate-300 p-0.5 text-xs font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Pill */}
              <div className="hidden sm:flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 px-3 py-1 rounded-full text-slate-300 text-xs font-medium">
                <User className="h-3.5 w-3.5 text-orange-400" />
                <span>{user.full_name}</span>
                <span className="bg-orange-500/20 text-orange-300 text-[10px] font-bold px-1.5 py-0.2 rounded-full uppercase ml-1">
                  {role}
                </span>
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="hidden sm:flex items-center gap-1 text-slate-400 hover:text-red-400 transition-colors text-xs font-bold"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-slate-300 hover:text-white px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="bg-orange-500 hover:bg-orange-600 text-white px-3.5 py-1.5 rounded-lg text-sm font-bold shadow-md shadow-orange-500/10 transition-colors"
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          {user && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-400 hover:text-white transition-colors"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Links Menu */}
      {user && mobileMenuOpen && (
        <div className="md:hidden mt-3 bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
          {getLinks().map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className="text-slate-300 hover:text-white px-3 py-2 rounded-lg hover:bg-slate-800/40 text-sm font-semibold transition-colors"
            >
              {link.name}
            </Link>
          ))}
          <div className="border-t border-slate-850 my-2 pt-2 flex flex-col gap-2">
            <div className="px-3 text-slate-400 text-xs font-medium flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-orange-400" />
              <span>Signed in as: <strong className="text-slate-200">{user.full_name} ({role})</strong></span>
            </div>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="flex items-center gap-2 text-red-400 hover:bg-red-500/10 px-3 py-2 rounded-lg text-sm font-semibold transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
