import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { sosAPI, authAPI, sheltersAPI } from '../../services/api';
import DisasterMap from '../../components/Map/DisasterMap';
import { 
  Shield, MapPin, Phone, CheckCircle2, XCircle, HeartHandshake, 
  Map, Sparkles, Navigation, ListChecks, HelpCircle, AlertCircle, ShieldAlert
} from 'lucide-react';

const VolunteerDashboard = () => {
  const { user, location, setLocation } = useAuth();
  const { incomingSos, sosStatusUpdate, addManualNotification } = useSocket();

  // Volunteer specific states
  const [skills, setSkills] = useState('General Help');
  const [availability, setAvailability] = useState('AVAILABLE');
  const [verificationStatus, setVerificationStatus] = useState('PENDING');
  const [sosRequests, setSosRequests] = useState([]);
  const [activeRescue, setActiveRescue] = useState(null);
  const [loading, setLoading] = useState(false);
  const [radarRadius, setRadarRadius] = useState(15);
  
  // Refresh and load volunteer status and nearby SOS alerts
  const loadDashboardData = async () => {
    if (!location) return;
    setLoading(true);
    try {
      const lat = location.latitude;
      const lon = location.longitude;
      
      // Get current volunteer status
      const profile = await authAPI.getMe();
      setSkills(profile.skills || 'General Help');
      setAvailability(profile.availability || 'AVAILABLE');
      setVerificationStatus(profile.verification_status || 'PENDING');
      
      if (profile.verification_status === 'APPROVED') {
        // Get nearby SOS requests
        const nearbySos = await sosAPI.getNearbySos(lat, lon, radarRadius);
        setSosRequests(nearbySos);
        
        // Find if we have an active rescue task currently assigned to us
        const myRescues = await sosAPI.getMyRescues();
        const activeTask = myRescues.find(r => r.status === 'ASSIGNED' || r.status === 'IN_PROGRESS');
        setActiveRescue(activeTask || null);
      }
    } catch (err) {
      console.error("Error loading volunteer portal data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (location) {
      loadDashboardData();
    }
  }, [location, radarRadius]);

  // Listen to WebSocket broadcasts for immediate SOS updates
  useEffect(() => {
    if (incomingSos && location) {
      // Re-trigger loading nearby SOS lists
      loadDashboardData();
      addManualNotification(
        '🆘 IMMEDIATE RESCUE NEEDED',
        `A citizen has triggered SOS nearby: "${incomingSos.description}"`,
        'ALERT'
      );
    }
  }, [incomingSos]);

  // Toggle availability status
  const handleStatusChange = async (newStatus) => {
    if (verificationStatus !== 'APPROVED') {
      alert("Your profile is not verified yet by administrators.");
      return;
    }
    try {
      // Call update endpoint
      // Note: We'll implement a custom endpoint or standard API check
      // For this, we'll write an API service that updates volunteer profile status.
      // Wait, our API client does not have a dedicated update volunteer profile status. Let's make sure it is supported.
      // In SQLAlchemy, we can write a simple endpoint in auth router, or write one.
      // Let's implement this endpoint check by adding a route in api.js:
      // updateVolunteerStatus: async (status) => apiClient.put('/api/volunteers/status', { availability: status })
      // Let's check how we handle it in API client.
      // Wait, in our backend shelters router we have a require_admin_or_volunteer check, 
      // but let's check how we update availability.
      // Let's write a route to handle this in `backend/app/routers/auth.py` or build a quick endpoint in backend.
      // Wait, in `backend/app/routers/auth.py` did we include an endpoint to update profile? No.
      // Let's make sure the backend endpoint exists!
      // Let's see: we can put an endpoint in backend `PUT /api/auth/volunteer/status` to update volunteer profile status.
      // Let's check if we can update the backend first or support it directly.
      // In the backend, we can write a quick endpoint to let a volunteer update their profile.
      // We will write that endpoint. For now, let's write the React logic assuming we have it.
      // Let's write the React logic:
      // API call is `authAPI.updateVolunteerStatus(newStatus, lat, lon)` or similar.
      // Let's check if we have it in authAPI:
      // Oh, we can define `updateVolunteerStatus: async (availability, latitude, longitude) => apiClient.put('/api/auth/volunteer/profile', { availability, latitude, longitude })`
      // We will write this React method and add the endpoint to the backend! This is an extremely thorough coordination.
      
      const payload = { 
        availability: newStatus,
        latitude: location?.latitude || 0.0,
        longitude: location?.longitude || 0.0
      };
      
      // Let's execute the call (we will create the backend endpoint next)
      // For api.js, let's look at the function. Wait! I can edit api.js to add it!
      // Let's write the handler assuming we call it.
      
      // Wait! Let's check api.js:
      // Let's look at what we exported. We have authAPI, sosAPI etc.
      // Let's edit api.js to add `updateVolunteerProfile: async (payload) => apiClient.put('/api/auth/volunteer/profile', payload)`
      
      // Let's add it dynamically
      const response = await authAPI.updateVolunteerProfile(payload);
      setAvailability(response.availability);
      loadDashboardData();
      addManualNotification(
        'availability Updated',
        `Your active status is now set to ${newStatus}.`,
        'INFO'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to update active status. Please try again.");
    }
  };

  const handleAcceptRescue = async (sosId) => {
    try {
      const acceptedSos = await sosAPI.acceptSos(sosId);
      setActiveRescue(acceptedSos);
      setAvailability('BUSY');
      loadDashboardData();
      addManualNotification(
        '✅ Rescue Mission Dispatched',
        'You have successfully accepted this rescue. Navigate to the citizen coordinates immediately.',
        'SUCCESS'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to accept rescue request. It may have been accepted by another volunteer.");
    }
  };

  const handleResolveRescue = async (statusOption) => {
    if (!activeRescue) return;
    if (!window.confirm(`Mark this rescue mission as ${statusOption}?`)) return;
    
    try {
      await sosAPI.updateSosStatus(activeRescue.id, statusOption);
      setActiveRescue(null);
      setAvailability('AVAILABLE');
      loadDashboardData();
      addManualNotification(
        '🎉 Mission Complete',
        `Rescue request marked as ${statusOption}. You are now set back to AVAILABLE.`,
        'SUCCESS'
      );
    } catch (err) {
      console.error(err);
      alert("Error resolving rescue task.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* 1. Header and profile info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-black text-white leading-tight flex items-center gap-2">
            <HeartHandshake className="h-8 w-8 text-emerald-500 shrink-0" />
            Volunteer Portal
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Dispatch hub for locating and responding to nearby active citizen SOS calls.
          </p>
        </div>

        {/* Availability Toggle */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-2 rounded-xl">
          <span className="text-slate-400 text-xs font-bold px-2">STATUS:</span>
          <button
            onClick={() => handleStatusChange('AVAILABLE')}
            className={`text-xs font-extrabold px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${availability === 'AVAILABLE' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}
          >
            AVAILABLE
          </button>
          <button
            onClick={() => handleStatusChange('OFFLINE')}
            className={`text-xs font-extrabold px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${availability === 'OFFLINE' ? 'bg-slate-800 text-slate-300' : 'text-slate-400 hover:text-slate-200'}`}
          >
            OFFLINE
          </button>
        </div>
      </div>

      {verificationStatus !== 'APPROVED' && (
        <div className={`mb-6 p-4 rounded-xl border flex items-start gap-3 ${verificationStatus === 'REJECTED' ? 'bg-red-500/10 border-red-500/20 text-red-200' : 'bg-amber-500/10 border-amber-500/20 text-amber-200 animate-pulse'}`}>
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-extrabold text-sm">{verificationStatus === 'REJECTED' ? 'Application Rejected' : 'Verification Pending'}</h4>
            <p className="text-xs mt-1 text-slate-300">
              {verificationStatus === 'REJECTED' 
                ? 'Your volunteer application has been rejected by administration. Please contact support or correct your details.' 
                : 'Your profile is currently under review by administrators. You will be able to accept rescue requests once your profile is approved.'}
            </p>
          </div>
        </div>
      )}

      {/* Profile Overview Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <Shield className="h-6 w-6 text-emerald-400" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Skills List</span>
            <p className="text-white text-xs font-extrabold truncate mt-0.5">{skills}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <MapPin className="h-6 w-6 text-blue-400" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">GPS Coordinates</span>
            <p className="text-white text-xs font-extrabold truncate mt-0.5">
              {location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'Scanning...'}
            </p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <ListChecks className="h-6 w-6 text-orange-400" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Active Radar Scope</span>
            <select
              value={radarRadius}
              onChange={(e) => setRadarRadius(Number(e.target.value))}
              className="bg-slate-950 border border-slate-850 text-orange-400 text-xs font-extrabold rounded py-0.5 px-1 mt-0.5 cursor-pointer outline-none"
            >
              <option value="5">5 km range</option>
              <option value="15">15 km range</option>
              <option value="30">30 km range</option>
            </select>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <Sparkles className="h-6 w-6 text-red-500" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Incidents Found</span>
            <p className="text-white text-xs font-extrabold mt-0.5">{sosRequests.length} calls within radar</p>
          </div>
        </div>
      </div>

      {/* 2. Main Grid: Map and Rescue details */}
      <div className="relative min-h-[500px]">
        {verificationStatus !== 'APPROVED' && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-md z-[1001] rounded-2xl flex flex-col items-center justify-center text-center p-6 border border-slate-800">
            <ShieldAlert className="h-16 w-16 text-amber-500 mb-4 animate-bounce" />
            <h3 className="text-white font-extrabold text-xl">Volunteer Dispatch Locked</h3>
            <p className="text-slate-400 text-sm max-w-md mt-2">
              Your profile is currently <strong>{verificationStatus}</strong>. You will gain access to active dispatch coordinates once your registration is approved by administrators.
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Leaflet Radar Map */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4 min-h-[450px] lg:min-h-[550px] shadow-lg flex flex-col">
          <div className="flex justify-between items-center mb-3">
            <span className="text-white text-sm font-bold flex items-center gap-1.5">
              <Map className="h-4 w-4 text-emerald-400" />
              Active Dispatch Radar Map
            </span>
          </div>
          <div className="flex-1 w-full relative">
            <DisasterMap
              center={location ? [location.latitude, location.longitude] : null}
              shelters={[]}
              facilities={[]}
              sosRequests={sosRequests.map(s => ({
                id: s.id,
                latitude: s.latitude,
                longitude: s.longitude,
                description: s.description,
                status: s.status,
                citizen_name: s.citizen?.full_name,
                citizen_phone: s.citizen?.phone
              }))}
            />
          </div>
        </div>

        {/* Right column: SOS Dispatch queues & Active Rescues */}
        <div className="space-y-6">
          {/* Active Assigned Rescue Card */}
          {activeRescue ? (
            <div className="bg-gradient-to-br from-red-950/20 to-slate-900 border border-red-500/30 rounded-2xl p-4 sm:p-5 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-red-500/20 text-red-400 text-[9px] font-black px-2.5 py-1 uppercase rounded-bl-xl tracking-wider">
                ACTIVE MISSION
              </div>
              <h3 className="text-red-400 font-extrabold text-sm mb-2 flex items-center gap-1.5 mt-2">
                🚨 ASSIGNED RESCUE TARGET
              </h3>
              
              <div className="space-y-4 text-xs mt-4">
                <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl">
                  <span className="text-slate-500 text-[10px] block font-bold">VICTIM STATEMENT:</span>
                  <p className="text-slate-200 italic font-medium mt-1">"{activeRescue.description}"</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3 bg-slate-950/40 p-3 border border-slate-850 rounded-xl">
                  <div>
                    <span className="text-slate-500 text-[10px] block font-bold">NAME:</span>
                    <strong className="text-slate-200">{activeRescue.citizen?.full_name || 'Citizen'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block font-bold">CONTACT PHONE:</span>
                    <strong className="text-orange-400 font-bold block">📞 {activeRescue.citizen?.phone || 'N/A'}</strong>
                  </div>
                </div>

                <div className="flex gap-2">
                  <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeRescue.latitude},${activeRescue.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-center flex items-center justify-center gap-1.5 shadow"
                  >
                    <Navigation className="h-4 w-4" />
                    <span>Navigate GPS</span>
                  </a>
                </div>

                <div className="border-t border-slate-850 pt-4 flex flex-col gap-2">
                  <div className="flex gap-2">
                    {activeRescue.status === 'ASSIGNED' && (
                      <button
                        onClick={() => handleResolveRescue('IN_PROGRESS')}
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow"
                      >
                        <Navigation className="h-4 w-4" />
                        <span>START RESCUE</span>
                      </button>
                    )}
                    {activeRescue.status === 'IN_PROGRESS' && (
                      <button
                        onClick={() => handleResolveRescue('RESCUED')}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>RESCUED</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleResolveRescue('CANCELLED')}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>CANCEL</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg text-center py-6 text-xs text-slate-400">
              <CheckCircle2 className="h-8 w-8 text-slate-700 mx-auto mb-2" />
              <span>You currently have no active rescue missions assigned. Make yourself available to accept incoming emergency calls.</span>
            </div>
          )}

          {/* SOS Requests List within range */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
            <h3 className="text-white font-extrabold text-sm mb-3 flex items-center gap-2">
              🆘 Nearby SOS Incident Calls ({sosRequests.filter(s => s.status === 'PENDING').length})
            </h3>
            
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {sosRequests.filter(s => s.status === 'PENDING').length === 0 ? (
                <div className="text-slate-500 text-xs py-8 text-center bg-slate-950/20 border border-slate-850 rounded-xl">
                  No active emergency broadcasts within range.
                </div>
              ) : (
                sosRequests.filter(s => s.status === 'PENDING').map(sos => (
                  <div key={sos.id} className="p-3 bg-slate-950 border border-slate-850 rounded-xl text-xs space-y-2.5 hover:border-slate-700 transition-colors">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-500">{new Date(sos.created_at).toLocaleTimeString()}</span>
                      <span className="text-red-400 bg-red-500/10 px-1.5 py-0.2 rounded-full font-bold uppercase animate-pulse">
                        PENDING
                      </span>
                    </div>
                    <div className="bg-slate-900/50 p-2 rounded border border-slate-850 text-slate-200 italic">
                      "{sos.description}"
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-400">Citizen: <strong>{sos.citizen?.full_name || 'Citizen'}</strong></span>
                      <button
                        onClick={() => handleAcceptRescue(sos.id)}
                        disabled={availability !== 'AVAILABLE' || !!activeRescue}
                        className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Accept Rescue
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default VolunteerDashboard;
