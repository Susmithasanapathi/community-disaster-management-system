import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { 
  alertsAPI, sheltersAPI, sosAPI, missingAPI, aiAPI 
} from '../../services/api';
import DisasterMap from '../../components/Map/DisasterMap';
import { 
  ShieldAlert, Send, Eye, Brain, Compass, Users, Sparkles, 
  MapPin, Phone, Upload, UserMinus, Plus, AlertCircle, HelpCircle,
  X, CheckCircle2, Clock, Flame, Activity, Info, Navigation
} from 'lucide-react';

const CitizenDashboard = () => {
  const { user, location } = useAuth();
  const { addManualNotification } = useSocket();
  const locationRoute = useLocation();
  
  // Tab state: map, ai, missing
  const [activeTab, setActiveTab] = useState('map');

  // Loading, error, and empty states
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Toast Notification state
  const [toasts, setToasts] = useState([]);
  
  const showToast = (title, message, type = 'INFO') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  useEffect(() => {
    if (locationRoute.pathname === '/ai-chatbot') {
      setActiveTab('ai');
    } else if (locationRoute.pathname === '/missing-persons') {
      setActiveTab('missing');
    } else {
      setActiveTab('map');
    }
  }, [locationRoute.pathname]);
  
  // Data states
  const [alerts, setAlerts] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [mySosRequests, setMySosRequests] = useState([]);
  const [missingPersons, setMissingPersons] = useState([]);
  const [myReports, setMyReports] = useState([]);
  
  // SOS form and confirmation states
  const [sosDescription, setSosDescription] = useState('');
  const [selectedSosCategory, setSelectedSosCategory] = useState('');
  const [showSosModal, setShowSosModal] = useState(false);
  const [sosLoading, setSosLoading] = useState(false);
  const [mapRadius, setMapRadius] = useState(15);
  
  // AI Chatbot State
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { role: 'model', parts: ['Hello! I am your AI Emergency Assistant. How can I help you stay safe today? Ask me about first aid or disaster safety guidelines.'] }
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  
  // AI Flood Risk State
  const [floodParams, setFloodParams] = useState({
    rainfall: 120,
    river_level: 4.5,
    temperature: 25,
    humidity: 70,
    historical_flood: 1
  });
  const [floodResult, setFloodResult] = useState(null);
  const [floodLoading, setFloodLoading] = useState(false);
  
  // AI Damage Detection State
  const [damageImage, setDamageImage] = useState(null);
  const [damagePreview, setDamagePreview] = useState('');
  const [damageResult, setDamageResult] = useState(null);
  const [damageLoading, setDamageLoading] = useState(false);
  
  // Missing Person Report State
  const [missingForm, setMissingForm] = useState({
    name: '',
    age: '',
    gender: 'Male',
    last_seen_location: '',
    last_seen_time: '',
    description: '',
    contact_phone: user?.phone || ''
  });
  const [missingPhoto, setMissingPhoto] = useState(null);
  const [missingPhotoPreview, setMissingPhotoPreview] = useState('');
  const [reportingLoading, setReportingLoading] = useState(false);

  // Load Dashboard Data
  const loadData = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setErrorMsg('');
    try {
      const lat = location?.latitude || 12.9716;
      const lon = location?.longitude || 77.5946;
      
      const [alertsData, sheltersData, facilitiesData, sosData, missingData, myReportsData] = await Promise.all([
        alertsAPI.getAlerts(lat, lon, true),
        sheltersAPI.getShelters(lat, lon, mapRadius),
        sheltersAPI.getFacilities(lat, lon),
        sosAPI.getMySos(),
        missingAPI.getReports('MISSING'),
        missingAPI.getMyReports()
      ]);
      
      setAlerts(alertsData);
      setShelters(sheltersData);
      setFacilities(facilitiesData);
      setMySosRequests(sosData);
      setMissingPersons(missingData);
      setMyReports(myReportsData);
    } catch (err) {
      console.error("Error loading dashboard data:", err);
      setErrorMsg('Failed to sync live emergency feeds. Please refresh.');
      showToast('Connection Error', 'Failed to retrieve active warning updates.', 'ERROR');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (location) {
      loadData(true);
    }
  }, [location, mapRadius]);

  // SOS Submission with Stress-optimized presets
  const handleSendSos = async (e) => {
    if (e) e.preventDefault();
    if (!location) {
      alert("GPS location services are not available yet. Please enable location permissions.");
      return;
    }
    
    const finalDescription = selectedSosCategory 
      ? `[${selectedSosCategory.toUpperCase()}] ${sosDescription || 'Immediate rescue dispatch requested.'}` 
      : sosDescription || 'Immediate rescue dispatch requested.';

    setSosLoading(true);
    try {
      const newSos = await sosAPI.createSos(
        finalDescription,
        location.latitude,
        location.longitude
      );
      setMySosRequests(prev => [newSos, ...prev]);
      setSosDescription('');
      setSelectedSosCategory('');
      setShowSosModal(false);
      
      showToast('🆘 SOS Dispatched', 'Emergency teams and nearby volunteers notified.', 'SUCCESS');
      addManualNotification(
        '🆘 SOS Broadcast Sent',
        'Your coordinates and message have been broadcast to all nearby volunteers.',
        'SUCCESS'
      );
    } catch (err) {
      console.error(err);
      showToast('SOS Transmission Failed', 'Network error. Call local emergency numbers.', 'ERROR');
    } finally {
      setSosLoading(false);
    }
  };

  // AI Chatbot Submit
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    
    const userMsg = { role: 'user', parts: [chatMessage] };
    setChatHistory(prev => [...prev, userMsg]);
    setChatMessage('');
    setChatLoading(true);
    
    try {
      const apiHistory = chatHistory.map(h => ({
        role: h.role,
        parts: h.parts
      }));
      
      const response = await aiAPI.chatbotChat(chatMessage, apiHistory);
      setChatHistory(prev => [...prev, { role: 'model', parts: [response.response] }]);
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, { role: 'model', parts: ['⚠️ I experienced a connection issue. Please check your network. If you are in immediate danger, click the SOS button.'] }]);
    } finally {
      setChatLoading(false);
    }
  };

  // AI Flood Risk Evaluation
  const handleFloodSubmit = async (e) => {
    e.preventDefault();
    setFloodLoading(true);
    try {
      const response = await aiAPI.predictFloodRisk(floodParams);
      setFloodResult(response);
      showToast('Model Evaluation Complete', `Calculated risk level: ${response.risk_level}`, 'INFO');
    } catch (err) {
      console.error(err);
      showToast('Calculation Failed', 'Verify meteorology inputs.', 'ERROR');
    } finally {
      setFloodLoading(false);
    }
  };

  // AI Damage Detection
  const handleDamageFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setDamageImage(file);
      setDamagePreview(URL.createObjectURL(file));
      setDamageResult(null);
    }
  };

  const handleDamageDetect = async () => {
    if (!damageImage || !location) return;
    setDamageLoading(true);
    try {
      const response = await aiAPI.detectDamage(
        location.latitude,
        location.longitude,
        damageImage
      );
      setDamageResult(response);
      showToast('Vision Sweep Complete', `Damage severity: ${response.damage_level}`, 'INFO');
      addManualNotification(
        '🔬 AI Image Analysis Complete',
        `Damage Classified as: ${response.damage_level} (Conf: ${(response.confidence * 100).toFixed(0)}%)`,
        'INFO'
      );
    } catch (err) {
      console.error(err);
      showToast('Vision analysis failed', 'Check image resolution.', 'ERROR');
    } finally {
      setDamageLoading(false);
    }
  };

  // Report Missing Person Submit
  const handleMissingPhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMissingPhoto(file);
      setMissingPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleMissingSubmit = async (e) => {
    e.preventDefault();
    setReportingLoading(true);
    
    const formData = new FormData();
    formData.append('name', missingForm.name);
    if (missingForm.age) formData.append('age', missingForm.age);
    formData.append('gender', missingForm.gender);
    formData.append('last_seen_location', missingForm.last_seen_location);
    if (missingForm.last_seen_time) formData.append('last_seen_time', missingForm.last_seen_time);
    formData.append('description', missingForm.description);
    formData.append('contact_phone', missingForm.contact_phone);
    if (missingPhoto) formData.append('photo', missingPhoto);
    
    try {
      const newReport = await missingAPI.createReport(formData);
      setMyReports(prev => [newReport, ...prev]);
      
      // Reset form
      setMissingForm({
        name: '',
        age: '',
        gender: 'Male',
        last_seen_location: '',
        last_seen_time: '',
        description: '',
        contact_phone: user?.phone || ''
      });
      setMissingPhoto(null);
      setMissingPhotoPreview('');
      showToast('Report Filed', 'Missing person information broadcast successfully.', 'SUCCESS');
      loadData(false);
    } catch (err) {
      console.error(err);
      showToast('Filing Failed', 'Check telephone format inputs.', 'ERROR');
    } finally {
      setReportingLoading(false);
    }
  };

  const handleMarkFound = async (id) => {
    if (!window.confirm("Confirm: Mark this missing person report as resolved?")) return;
    try {
      await missingAPI.markAsFound(id);
      showToast('Status Updated', 'Marked missing person as found.', 'SUCCESS');
      loadData(false);
    } catch (err) {
      console.error(err);
      showToast('Update Failed', 'Missing person report status update failed.', 'ERROR');
    }
  };

  // Static safety guides
  const safetyGuides = [
    { title: '🌊 Flood Prep', desc: 'Secure utilities, move to higher floors immediately, keep clean drinking water stored.' },
    { title: '🌀 Cyclone Prep', desc: 'Secure all doors, close windows, prepare dry food, stay inside the interior rooms.' },
    { title: '🧱 Landslide Prep', desc: 'Evacuate low slopes immediately if you notice soil shift or tree root cracking.' },
    { title: '🏥 Severe Bleeding', desc: 'Apply constant direct compression with clean cloth. Elevate wound above heart level.' }
  ];

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 select-none">
      
      {/* Toast Notifications Layer */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
        {toasts.map(t => (
          <div 
            key={t.id} 
            className={`border rounded-xl p-3.5 shadow-xl flex gap-3 text-xs text-white items-start transition-all duration-300 ${
              t.type === 'SUCCESS' ? 'bg-emerald-950 border-emerald-500' :
              t.type === 'ERROR' ? 'bg-red-950 border-red-500' : 'bg-slate-900 border-slate-800'
            }`}
          >
            {t.type === 'SUCCESS' && <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />}
            {t.type === 'ERROR' && <AlertCircle className="h-4.5 w-4.5 text-red-400 shrink-0" />}
            {t.type === 'INFO' && <Info className="h-4.5 w-4.5 text-blue-400 shrink-0" />}
            <div>
              <strong className="font-extrabold block text-[11px] uppercase tracking-wider">{t.title}</strong>
              <p className="text-slate-300 text-[10px] mt-0.5 leading-relaxed">{t.message}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Header and Floating Stress SOS Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-3xl font-black text-white leading-tight">
            Emergency Response Portal
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Live local warnings, safe shelter logistics directory, and AI decision-support tools.
          </p>
        </div>

        {/* Large Visible SOS Dispatch Button */}
        <div>
          <button
            onClick={() => setShowSosModal(true)}
            className="w-full md:w-auto bg-red-600 hover:bg-red-700 text-white font-black text-sm tracking-wider uppercase px-8 py-4 rounded-xl shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <AlertCircle className="h-5 w-5 animate-pulse" />
            <span>Request Emergency SOS</span>
          </button>
        </div>
      </div>

      {/* Stress-Optimized Emergency SOS Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl relative space-y-4">
            <button 
              onClick={() => setShowSosModal(false)}
              className="absolute right-4 top-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 text-red-500">
              <AlertCircle className="h-6 w-6" />
              <h3 className="text-white font-extrabold text-base uppercase">Emergency SOS Request</h3>
            </div>
            
            <p className="text-slate-400 text-xs leading-relaxed">
              Verify your coordinates. Triggering this dispatch notifies all nearby certified rescue volunteers and the central operations desk.
            </p>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-850 flex items-center gap-2 text-[10px]">
              <MapPin className="h-4 w-4 text-orange-400 shrink-0" />
              <span className="text-slate-300 font-mono">
                {location ? `Verified GPS coordinates: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}` : "Acquiring GPS location lock..."}
              </span>
            </div>

            {/* Emergency presets categories */}
            <div className="space-y-2">
              <label className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Select Emergency Category</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: '🩹 Injury / First Aid', val: 'Medical' },
                  { label: '🌊 Flood / Water Trap', val: 'Flood' },
                  { label: '🔥 Collapse / Fire', val: 'Fire' },
                  { label: '🛡️ Immediate Danger', val: 'Danger' }
                ].map(cat => (
                  <button
                    key={cat.val}
                    type="button"
                    onClick={() => setSelectedSosCategory(cat.val)}
                    className={`py-2 px-3 rounded-lg border font-bold text-left transition-colors cursor-pointer ${
                      selectedSosCategory === cat.val 
                        ? 'bg-red-600 border-red-500 text-white' 
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Optional Details</label>
              <input
                type="text"
                value={sosDescription}
                onChange={(e) => setSosDescription(e.target.value)}
                placeholder="Specific instructions, e.g., floor number..."
                className="w-full bg-slate-950 border border-slate-800 text-white text-xs py-2.5 px-3 rounded-lg outline-none"
              />
            </div>

            <button
              onClick={() => handleSendSos()}
              disabled={sosLoading || !location}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-extrabold py-3 rounded-xl transition-colors cursor-pointer disabled:opacity-50 text-xs uppercase tracking-wider"
            >
              {sosLoading ? 'Transmitting coordinates...' : '🚨 Confirm and Dispatch SOS'}
            </button>
          </div>
        </div>
      )}

      {/* Dynamic Warning Alerts Banner - Clear Severity Indicators */}
      {alerts.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-start gap-3">
          <ShieldAlert className="h-6 w-6 text-red-500 shrink-0 mt-0.5" />
          <div className="space-y-1 w-full">
            <h3 className="text-red-400 font-extrabold text-xs uppercase tracking-wider">
              Critical Warning Alerts In Effect
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
              {alerts.map(a => (
                <div 
                  key={a.id} 
                  className={`p-3 rounded-xl border flex justify-between items-center text-xs ${
                    a.severity === 'CRITICAL' ? 'bg-red-950/40 border-red-700/60 text-red-400' :
                    a.severity === 'HIGH' ? 'bg-orange-950/40 border-orange-700/60 text-orange-400' :
                    'bg-amber-950/40 border-amber-700/60 text-amber-400'
                  }`}
                >
                  <div>
                    <strong className="block font-bold text-white text-[11px]">{a.title}</strong>
                    <span className="text-[10px] text-slate-400 leading-relaxed block mt-0.5">{a.description}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                    a.severity === 'CRITICAL' ? 'bg-red-600 text-white' :
                    a.severity === 'HIGH' ? 'bg-orange-600 text-white' : 'bg-amber-500 text-slate-950'
                  }`}>
                    {a.severity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs bar */}
      <div className="flex border-b border-slate-800 gap-1 overflow-x-auto scrollbar-none">
        {[
          { key: 'map', label: 'Interactive Map', icon: Compass },
          { key: 'ai', label: 'AI Safety Center', icon: Brain },
          { key: 'missing', label: 'Missing Persons', icon: Users }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-3 font-extrabold text-xs tracking-wider uppercase border-b-2 shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.key 
                  ? 'border-orange-500 text-white' 
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error state alert panel */}
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded-xl flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => loadData(true)} className="underline font-bold cursor-pointer">Retry</button>
        </div>
      )}

      {/* Loading Skeleton indicators */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl h-[450px]" />
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl h-56" />
            <div className="bg-slate-900 border border-slate-800 rounded-2xl h-56" />
          </div>
        </div>
      ) : (
        /* Tab panels contents */
        <>
          {activeTab === 'map' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Live Map Panel */}
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4 min-h-[450px] lg:min-h-[550px] shadow-lg flex flex-col justify-between">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Compass className="h-4 w-4 text-orange-400" />
                    Live Evacuation Logistics Map
                  </span>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="text-slate-400">Search Radius:</span>
                    <select
                      value={mapRadius}
                      onChange={(e) => setMapRadius(Number(e.target.value))}
                      className="bg-slate-950 border border-slate-850 text-white py-1 px-1.5 rounded outline-none cursor-pointer"
                    >
                      <option value="5">5 km</option>
                      <option value="15">15 km</option>
                      <option value="35">35 km</option>
                    </select>
                  </div>
                </div>
                <div className="flex-1 w-full relative min-h-[380px]">
                  <DisasterMap
                    center={location ? [location.latitude, location.longitude] : null}
                    alerts={alerts}
                    shelters={shelters}
                    facilities={facilities}
                    sosRequests={mySosRequests}
                  />
                </div>
              </div>

              {/* Map Sidebar listings */}
              <div className="space-y-6">
                
                {/* Nearest Shelters List */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
                  <h3 className="text-white font-extrabold text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    🏠 Active Safe Shelters ({shelters.length})
                  </h3>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {shelters.length === 0 ? (
                      <div className="text-slate-500 text-xs py-8 text-center italic bg-slate-950/20 border border-slate-850 rounded-xl">
                        No active safe shelters found within radius scan.
                      </div>
                    ) : (
                      shelters.map(s => {
                        const occupancyPct = (s.current_occupancy / s.capacity) * 100;
                        return (
                          <div key={s.id} className="p-3 bg-slate-950/50 border border-slate-850 rounded-xl space-y-2">
                            <div className="flex justify-between items-start gap-2 text-xs">
                              <h4 className="text-slate-200 font-extrabold truncate">{s.name}</h4>
                              <span className={`px-2 py-0.2 rounded-full text-[9px] font-black uppercase shrink-0 ${
                                occupancyPct > 85 ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
                              }`}>
                                {s.current_occupancy} / {s.capacity} Occupied
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400">{s.address}</p>
                            <div className="flex justify-between items-center text-[10px] pt-1 border-t border-slate-850/40">
                              <span className="text-slate-500">📞 {s.contact_phone}</span>
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-orange-400 font-extrabold hover:underline flex items-center gap-0.5"
                              >
                                <Navigation className="h-3 w-3" />
                                <span>Directions</span>
                              </a>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* My active SOS broadcasts */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
                  <h3 className="text-white font-extrabold text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    📋 Active SOS Logs ({mySosRequests.length})
                  </h3>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {mySosRequests.length === 0 ? (
                      <div className="text-slate-500 text-xs py-8 text-center italic bg-slate-950/20 border border-slate-850 rounded-xl">
                        No active rescue dispatches filed.
                      </div>
                    ) : (
                      mySosRequests.map(s => (
                        <div 
                          key={s.id} 
                          className={`p-3 border rounded-xl bg-slate-950/40 text-xs ${
                            s.status === 'RESCUED' ? 'border-emerald-500/20' :
                            s.status === 'PENDING' ? 'border-red-500/20' : 'border-amber-500/20'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] text-slate-500 font-mono">{new Date(s.created_at).toLocaleTimeString()}</span>
                            <span className={`px-2 py-0.2 rounded-full text-[9px] font-black uppercase ${
                              s.status === 'PENDING' ? 'bg-red-500/20 text-red-400' :
                              s.status === 'ASSIGNED' ? 'bg-amber-500/20 text-amber-400' :
                              s.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-emerald-500/20 text-emerald-400'
                            }`}>
                              {s.status}
                            </span>
                          </div>
                          <p className="text-slate-200 mt-2 italic">"{s.description}"</p>
                          {s.volunteer && (
                            <div className="mt-2.5 p-2 bg-slate-900 border border-slate-850 rounded-lg text-[10px] space-y-0.5">
                              <span className="text-slate-400 font-medium block">Rescuer Assigned:</span>
                              <strong className="text-slate-200 font-bold block">{s.volunteer.full_name}</strong>
                              <span className="text-orange-400 font-bold block">📞 {s.volunteer.phone}</span>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

          {activeTab === 'ai' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Predictions column */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* Flood model */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
                  <div>
                    <h3 className="text-white font-extrabold text-sm mb-1 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-orange-400" />
                      Flood Risk Classifier
                    </h3>
                    <p className="text-slate-400 text-xs">
                      Evaluates potential high-water risk levels based on atmospheric attributes.
                    </p>
                  </div>

                  <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] p-2.5 rounded-xl font-medium flex gap-1.5 items-start">
                    <Info className="h-4 w-4 shrink-0" />
                    <span><strong>DECISION SUPPORT NOTICE:</strong> This is a prototype predictive model for guidance only. It is NOT an authoritative government warning. In critical emergencies, rely strictly on official declared alerts.</span>
                  </div>

                  <form onSubmit={handleFloodSubmit} className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Precipitation (Rainfall)</span>
                        <span className="text-orange-400 font-bold">{floodParams.rainfall} mm</span>
                      </div>
                      <input
                        type="range" min="0" max="400"
                        value={floodParams.rainfall}
                        onChange={(e) => setFloodParams(p => ({ ...p, rainfall: Number(e.target.value) }))}
                        className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-orange-500"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">River Water Level</span>
                        <span className="text-orange-400 font-bold">{floodParams.river_level} m</span>
                      </div>
                      <input
                        type="range" min="0" max="15" step="0.1"
                        value={floodParams.river_level}
                        onChange={(e) => setFloodParams(p => ({ ...p, river_level: Number(e.target.value) }))}
                        className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-orange-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400 block mb-0.5">Temp (°C)</span>
                        <input
                          type="number"
                          value={floodParams.temperature}
                          onChange={(e) => setFloodParams(p => ({ ...p, temperature: Number(e.target.value) }))}
                          className="w-full bg-slate-950 border border-slate-800 text-white py-1.5 px-2 rounded-lg outline-none"
                        />
                      </div>
                      <div>
                        <span className="text-slate-400 block mb-0.5">Humidity (%)</span>
                        <input
                          type="number"
                          value={floodParams.humidity}
                          onChange={(e) => setFloodParams(p => ({ ...p, humidity: Number(e.target.value) }))}
                          className="w-full bg-slate-950 border border-slate-800 text-white py-1.5 px-2 rounded-lg outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                        Historical Flood Zone
                      </label>
                      <select
                        value={floodParams.historical_flood}
                        onChange={(e) => setFloodParams(p => ({ ...p, historical_flood: Number(e.target.value) }))}
                        className="w-full bg-slate-950 border border-slate-800 text-white text-xs py-2 px-3 rounded-lg outline-none cursor-pointer"
                      >
                        <option value="1">Yes (History of flooding)</option>
                        <option value="0">No (No history of flooding)</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={floodLoading}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold py-2.5 rounded-lg cursor-pointer"
                    >
                      {floodLoading ? 'Calculating Models...' : 'Predict Flood Risk'}
                    </button>
                  </form>

                  {floodResult && (
                    <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl space-y-1.5 text-xs">
                      <span className="text-slate-500 text-[10px]">RISK CLASSIFICATION:</span>
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          floodResult.risk_level === 'HIGH' ? 'bg-red-500/20 text-red-400' :
                          floodResult.risk_level === 'MEDIUM' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {floodResult.risk_level} RISK
                        </span>
                        <span className="text-[10px] text-slate-400">Confidence: {(floodResult.confidence * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* OpenCV image analysis */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
                  <div>
                    <h3 className="text-white font-extrabold text-sm mb-1 flex items-center gap-2">
                      <Upload className="h-4 w-4 text-orange-400" />
                      Damage Analysis
                    </h3>
                    <p className="text-slate-400 text-xs">
                      Analyze photos of structural incidents to assess edge density and color variances.
                    </p>
                  </div>

                  <input
                    type="file" accept="image/*" id="cv-upload" className="hidden"
                    onChange={handleDamageFileChange}
                  />

                  {!damagePreview ? (
                    <label htmlFor="cv-upload" className="border-2 border-dashed border-slate-800 bg-slate-950/20 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer hover:border-slate-700 transition-colors">
                      <Upload className="h-7 w-7 text-slate-500 mb-1" />
                      <span className="text-xs text-slate-400">Select damage incident image</span>
                    </label>
                  ) : (
                    <div className="space-y-3 text-xs">
                      <img src={damagePreview} alt="Incident" className="w-full h-32 object-cover rounded-xl border border-slate-800" />
                      <div className="flex gap-2">
                        <label htmlFor="cv-upload" className="flex-1 text-center bg-slate-850 hover:bg-slate-800 text-slate-300 py-2 rounded-lg cursor-pointer font-bold">Change</label>
                        <button
                          onClick={handleDamageDetect} disabled={damageLoading}
                          className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-2 rounded-lg cursor-pointer font-bold"
                        >
                          {damageLoading ? 'Running OpenCV...' : 'Analyze'}
                        </button>
                      </div>
                    </div>
                  )}

                  {damageResult && (
                    <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 text-[10px]">ANALYSIS RATING:</span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                          damageResult.damage_level === 'SEVERE' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {damageResult.damage_level}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 italic">"{damageResult.explanation}"</p>
                    </div>
                  )}
                </div>

              </div>

              {/* Chatbot column */}
              <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between h-[550px]">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
                  <div>
                    <h3 className="text-white font-extrabold text-sm flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-orange-400" />
                      Gemini Emergency Assistant
                    </h3>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Automated safety advice and shelter finders.</span>
                  </div>
                  <span className="bg-orange-500/10 text-orange-400 text-[9px] font-bold px-2 py-0.5 rounded-full">Gemini Flash 2.5</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
                  {chatHistory.map((c, i) => (
                    <div key={i} className={`flex ${c.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-xl px-3 py-2.5 leading-relaxed ${
                        c.role === 'user' ? 'bg-orange-600 text-white' : 'bg-slate-950 border border-slate-850 text-slate-200'
                      }`}>
                        <p className="whitespace-pre-line font-medium text-[11px]">{c.parts[0]}</p>
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-950 border border-slate-850 rounded-xl px-3 py-2.5 text-slate-500 animate-pulse text-[11px]">Assistant is writing advice...</div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleChatSubmit} className="mt-3 flex gap-2 border-t border-slate-800 pt-3">
                  <input
                    type="text" required disabled={chatLoading} value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Ask: 'Safety during a flood?' or 'Where is shelter?'"
                    className="flex-1 bg-slate-950 border border-slate-800 text-white text-xs py-2 px-3 rounded-lg outline-none"
                  />
                  <button type="submit" disabled={chatLoading} className="bg-orange-600 hover:bg-orange-700 text-white p-2.5 rounded-lg cursor-pointer">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>

            </div>
          )}

          {activeTab === 'missing' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Form card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
                <div>
                  <h3 className="text-white font-extrabold text-sm mb-1 flex items-center gap-2">
                    <Plus className="h-4 w-4 text-emerald-400" />
                    Submit Missing Person Report
                  </h3>
                  <p className="text-slate-400 text-xs">
                    Alert local volunteers and coordinators. Upload photos of relative.
                  </p>
                </div>

                <form onSubmit={handleMissingSubmit} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-slate-400 text-[10px] font-bold uppercase mb-1">Full Name</label>
                    <input
                      type="text" required value={missingForm.name}
                      onChange={(e) => setMissingForm(p => ({ ...p, name: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 text-white py-2 px-3 rounded-lg outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 text-[10px] font-bold uppercase mb-1">Age</label>
                      <input
                        type="number" value={missingForm.age}
                        onChange={(e) => setMissingForm(p => ({ ...p, age: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 text-white py-2 px-3 rounded-lg outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-[10px] font-bold uppercase mb-1">Gender</label>
                      <select
                        value={missingForm.gender}
                        onChange={(e) => setMissingForm(p => ({ ...p, gender: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 text-white py-2 px-3 rounded-lg outline-none cursor-pointer"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] font-bold uppercase mb-1">Last Seen Location</label>
                    <input
                      type="text" value={missingForm.last_seen_location}
                      onChange={(e) => setMissingForm(p => ({ ...p, last_seen_location: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 text-white py-2 px-3 rounded-lg outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] font-bold uppercase mb-1">Last Seen Date</label>
                    <input
                      type="datetime-local" value={missingForm.last_seen_time}
                      onChange={(e) => setMissingForm(p => ({ ...p, last_seen_time: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 text-white py-2 px-3 rounded-lg outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] font-bold uppercase mb-1">Distinct Details</label>
                    <textarea
                      rows="2" value={missingForm.description}
                      onChange={(e) => setMissingForm(p => ({ ...p, description: e.target.value }))}
                      placeholder="e.g. blue raincoat..."
                      className="w-full bg-slate-950 border border-slate-800 text-white py-2 px-3 rounded-lg outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] font-bold uppercase mb-1">Contact Phone</label>
                    <input
                      type="tel" required value={missingForm.contact_phone}
                      onChange={(e) => setMissingForm(p => ({ ...p, contact_phone: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 text-white py-2 px-3 rounded-lg outline-none"
                    />
                  </div>
                  <div>
                    <input
                      type="file" accept="image/*" id="m-photo" className="hidden"
                      onChange={handleMissingPhotoChange}
                    />
                    {!missingPhotoPreview ? (
                      <label htmlFor="m-photo" className="border border-dashed border-slate-800 bg-slate-950/20 rounded-lg p-3 flex flex-col items-center justify-center cursor-pointer">
                        <span className="text-[10px] text-slate-500">Upload photograph (Optional)</span>
                      </label>
                    ) : (
                      <div className="flex gap-2 items-center">
                        <img src={missingPhotoPreview} alt="Preview" className="h-8 w-8 object-cover rounded" />
                        <label htmlFor="m-photo" className="text-[10px] text-slate-400 underline cursor-pointer">Change photo</label>
                      </div>
                    )}
                  </div>
                  <button
                    type="submit" disabled={reportingLoading}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-lg cursor-pointer"
                  >
                    {reportingLoading ? 'Filing Report...' : 'File Report'}
                  </button>
                </form>
              </div>

              {/* Listings column */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Active missing records list */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
                  <h3 className="text-white font-extrabold text-xs uppercase tracking-wider mb-3">
                    📢 Active Missing Persons Reports ({missingPersons.length})
                  </h3>
                  
                  {missingPersons.length === 0 ? (
                    <div className="text-slate-500 text-xs py-8 text-center italic bg-slate-950/20 border border-slate-850 rounded-xl">
                      No active missing persons reported currently.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[480px] overflow-y-auto pr-1">
                      {missingPersons.map(p => (
                        <div key={p.id} className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl flex gap-3 text-xs text-slate-300">
                          {p.photo_url ? (
                            <img src={`http://localhost:8000${p.photo_url}`} alt={p.name} className="h-14 w-14 object-cover rounded border border-slate-800 shrink-0" />
                          ) : (
                            <div className="h-14 w-14 bg-slate-900 border border-slate-800 rounded flex items-center justify-center shrink-0">
                              <Users className="h-5 w-5 text-slate-700" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex justify-between items-start gap-1">
                              <h4 className="font-extrabold text-white truncate">{p.name}</h4>
                              <span className="bg-red-500/10 text-red-400 text-[8px] font-black px-1.5 py-0.2 rounded-full uppercase shrink-0">{p.status}</span>
                            </div>
                            <p className="text-[10px] text-slate-400">{p.age ? `${p.age} yrs • ` : ''}{p.gender}</p>
                            <p className="text-[10px] text-slate-400 leading-snug">
                              <strong>Last seen:</strong> {p.last_seen_location || 'Unknown'} {p.last_seen_time ? `(${new Date(p.last_seen_time).toLocaleDateString()})` : ''}
                            </p>
                            <span className="text-[10px] text-orange-400 font-bold block">📞 Contact: {p.contact_phone}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* My reports section */}
                {myReports.length > 0 && (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
                    <h3 className="text-white font-extrabold text-xs uppercase tracking-wider mb-3">
                      👤 My Submitted Reports ({myReports.length})
                    </h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {myReports.map(p => (
                        <div key={p.id} className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl flex items-center justify-between text-xs text-slate-300">
                          <div>
                            <span className="font-bold text-white">{p.name}</span>
                            <span className={`ml-2 text-[8px] px-1.5 py-0.2 rounded-full font-bold uppercase ${
                              p.status === 'MISSING' ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-400'
                            }`}>{p.status}</span>
                          </div>
                          {p.status === 'MISSING' && (
                            <button
                              onClick={() => handleMarkFound(p.id)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg cursor-pointer"
                            >
                              Mark Found
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

            </div>
          )}
        </>
      )}

      {/* Direct Contact Numbers & Emergency Action Guidelines */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4">
        
        {/* Safety Tips card */}
        <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <h3 className="text-white font-extrabold text-xs uppercase tracking-wider mb-4 flex items-center gap-1.5">
            📖 Vital First Aid & Pre-Emptive Safety Guidelines
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
            {safetyGuides.map((guide, idx) => (
              <div key={idx} className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl">
                <h4 className="text-slate-200 font-extrabold">{guide.title}</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal">{guide.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency contact directory */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3 text-xs">
          <h3 className="text-white font-extrabold text-xs uppercase tracking-wider mb-2">
            🚨 Emergency Contact Directory
          </h3>
          <div className="flex justify-between items-center bg-slate-950 border border-slate-850 p-2.5 rounded-lg">
            <span className="text-slate-400">National Disaster (NDRF)</span>
            <strong className="text-red-400 font-bold font-mono">1078</strong>
          </div>
          <div className="flex justify-between items-center bg-slate-950 border border-slate-850 p-2.5 rounded-lg">
            <span className="text-slate-400">Ambulance Services</span>
            <strong className="text-red-500 font-bold font-mono">108</strong>
          </div>
          <div className="flex justify-between items-center bg-slate-950 border border-slate-850 p-2.5 rounded-lg">
            <span className="text-slate-400">Police Dispatch</span>
            <strong className="text-blue-400 font-bold font-mono">100</strong>
          </div>
          <div className="flex justify-between items-center bg-slate-950 border border-slate-850 p-2.5 rounded-lg">
            <span className="text-slate-400">Fire & Rescue Department</span>
            <strong className="text-orange-400 font-bold font-mono">101</strong>
          </div>
        </div>

      </div>

    </div>
  );
};

export default CitizenDashboard;
