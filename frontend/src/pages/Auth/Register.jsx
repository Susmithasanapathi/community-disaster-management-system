import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, Mail, Lock, User, Phone, Briefcase } from 'lucide-react';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    role: 'CITIZEN',
    skills: '',
    availability: 'AVAILABLE'
  });
  
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    // Construct request body matching UserRegister schema
    const payload = {
      email: formData.email,
      password: formData.password,
      full_name: formData.fullName,
      phone: formData.phone,
      role: formData.role,
      skills: formData.role === 'VOLUNTEER' ? formData.skills : null,
      availability: formData.role === 'VOLUNTEER' ? formData.availability : null
    };

    try {
      await register(payload);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2500);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail || 
        'Registration failed. Please make sure the email is unique.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(59,130,246,0.06),transparent_45%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_70%,rgba(245,158,11,0.06),transparent_40%)] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl shadow-2xl p-6 sm:p-8 relative z-10">
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-emerald-500/10 rounded-full border border-emerald-500/20 mb-3">
            <ShieldCheck className="h-8 w-8 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-black text-white text-center">Create Account</h2>
          <p className="text-slate-400 text-sm mt-1.5 text-center">
            Register to request help or volunteer during crises
          </p>
        </div>

        {success ? (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs px-4 py-4 rounded-xl font-bold mb-4 text-center leading-relaxed">
            🎉 Account created successfully! Redirecting you to login page...
          </div>
        ) : (
          <>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-3 rounded-lg font-semibold mb-4 leading-relaxed">
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-slate-300 text-xs font-extrabold uppercase tracking-wider mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <User className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="John Doe"
                    className="w-full bg-slate-950/80 border border-slate-800 hover:border-slate-700 focus:border-orange-500/80 rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-colors placeholder:text-slate-600"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-slate-300 text-xs font-extrabold uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Mail className="h-4 w-4" />
                  </span>
                  <input
                    type="email"
                    required
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@domain.com"
                    className="w-full bg-slate-950/80 border border-slate-800 hover:border-slate-700 focus:border-orange-500/80 rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-colors placeholder:text-slate-600"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-slate-300 text-xs font-extrabold uppercase tracking-wider mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Phone className="h-4 w-4" />
                  </span>
                  <input
                    type="tel"
                    required
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91-9876543210"
                    className="w-full bg-slate-950/80 border border-slate-800 hover:border-slate-700 focus:border-orange-500/80 rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-colors placeholder:text-slate-600"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-slate-300 text-xs font-extrabold uppercase tracking-wider mb-2">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    type="password"
                    required
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="At least 6 characters"
                    className="w-full bg-slate-950/80 border border-slate-800 hover:border-slate-700 focus:border-orange-500/80 rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-colors placeholder:text-slate-600"
                  />
                </div>
              </div>

              {/* Role Select */}
              <div>
                <label className="block text-slate-300 text-xs font-extrabold uppercase tracking-wider mb-2">
                  Choose Role
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-orange-500/80 rounded-xl py-2.5 px-3 text-white text-sm outline-none transition-colors"
                >
                  <option value="CITIZEN">Citizen (Receives alerts, SOS support)</option>
                  <option value="VOLUNTEER">Volunteer (Supports rescue teams)</option>
                </select>
              </div>

              {/* Volunteer Specific Fields */}
              {formData.role === 'VOLUNTEER' && (
                <div className="space-y-4 p-4 bg-slate-950/40 border border-slate-850 rounded-xl animate-fadeIn">
                  <div>
                    <label className="block text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
                      Volunteering Skills
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                        <Briefcase className="h-4 w-4" />
                      </span>
                      <input
                        type="text"
                        name="skills"
                        required
                        value={formData.skills}
                        onChange={handleChange}
                        placeholder="e.g., First Aid, Swimmer, Medical support"
                        className="w-full bg-slate-950/80 border border-slate-800 focus:border-orange-500/80 rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-colors placeholder:text-slate-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
                      Initial Availability Status
                    </label>
                    <select
                      name="availability"
                      value={formData.availability}
                      onChange={handleChange}
                      className="w-full bg-slate-950/80 border border-slate-800 focus:border-orange-500/80 rounded-xl py-2.5 px-3 text-white text-sm outline-none transition-colors"
                    >
                      <option value="AVAILABLE">Available for rescue</option>
                      <option value="OFFLINE">Offline / Inactive</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-orange-500/10 cursor-pointer disabled:opacity-50 mt-6"
              >
                {loading ? 'Processing...' : 'Register Account'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-slate-400 text-xs">
                Already have an account?{' '}
                <Link to="/login" className="text-orange-400 hover:text-orange-300 font-extrabold transition-colors">
                  Sign In
                </Link>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Register;
