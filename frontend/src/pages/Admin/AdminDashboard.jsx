import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { 
  alertsAPI, sheltersAPI, sosAPI, adminAPI 
} from '../../services/api';
import DisasterMap from '../../components/Map/DisasterMap';
import { 
  ShieldAlert, Users, HeartHandshake, AlertCircle, FileText, 
  Map, Trash2, Send, Plus, Award, CheckCircle2, Search, Compass, 
  Calendar, MapPin, SlidersHorizontal, Info, ChevronRight, XCircle, Navigation
} from 'lucide-react';

const AdminDashboard = () => {
  const { location } = useAuth();
  const { incomingSos, incomingAlert, addManualNotification } = useSocket();

  // Core Data states
  const [analytics, setAnalytics] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [sosRequests, setSosRequests] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [loading, setLoading] = useState(false);

  // Table Tabs state: alerts, sos, volunteers, shelters
  const [activeTab, setActiveTab] = useState('alerts');

  // Filter states
  const [filterLocation, setFilterLocation] = useState('');
  const [filterDisasterType, setFilterDisasterType] = useState('ALL');
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');

  // Form states
  const [newAlert, setNewAlert] = useState({
    title: '',
    description: '',
    disaster_type: 'FLOOD',
    severity: 'HIGH',
    latitude: '',
    longitude: '',
    radius_km: 10
  });
  
  const [alertFormOpen, setAlertFormOpen] = useState(false);
  const [alertLoading, setAlertLoading] = useState(false);

  // Refresh dashboard data
  const loadAdminData = async () => {
    setLoading(true);
    try {
      const lat = location?.latitude || 12.9716;
      const lon = location?.longitude || 77.5946;

      const [summary, allAlerts, allVolunteers, allSos, allShelters] = await Promise.all([
        adminAPI.getAnalytics(),
        alertsAPI.getAlerts(null, null, false), // Fetch all
        adminAPI.listVolunteers(),
        sosAPI.adminGetAllSos(),
        sheltersAPI.getShelters(lat, lon, 100)
      ]);

      setAnalytics(summary);
      setAlerts(allAlerts);
      setVolunteers(allVolunteers);
      setSosRequests(allSos);
      setShelters(allShelters);
    } catch (err) {
      console.error("Error fetching administrative data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [location]);

  // Live updates trigger reload
  useEffect(() => {
    if (incomingSos || incomingAlert) {
      loadAdminData();
    }
  }, [incomingSos, incomingAlert]);

  // Double click to pick map coordinates
  const handleMapCoordinateSelect = (lat, lon) => {
    setNewAlert(prev => ({
      ...prev,
      latitude: lat.toFixed(6),
      longitude: lon.toFixed(6)
    }));
    setAlertFormOpen(true);
    addManualNotification(
      '📍 Coordinates Selected',
      `Mapped location to: ${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      'INFO'
    );
  };

  // Create alert
  const handleCreateAlert = async (e) => {
    e.preventDefault();
    setAlertLoading(true);
    try {
      const payload = {
        title: newAlert.title,
        description: newAlert.description,
        disaster_type: newAlert.disaster_type,
        severity: newAlert.severity,
        latitude: parseFloat(newAlert.latitude),
        longitude: parseFloat(newAlert.longitude),
        affected_radius: parseFloat(newAlert.radius_km)
      };

      await alertsAPI.createAlert(payload);
      
      setNewAlert({
        title: '',
        description: '',
        disaster_type: 'FLOOD',
        severity: 'HIGH',
        latitude: '',
        longitude: '',
        radius_km: 10
      });
      setAlertFormOpen(false);
      loadAdminData();
      addManualNotification(
        '📢 Emergency Alert Published',
        'Warning broadcast coordinates transmitted successfully to all connected citizens.',
        'SUCCESS'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to publish alert. Verify coordinate inputs.");
    } finally {
      setAlertLoading(false);
    }
  };

  // Deactivate Alert
  const handleDeactivateAlert = async (id) => {
    if (!window.confirm("Are you sure you want to deactivate this disaster alert?")) return;
    try {
      await alertsAPI.deactivateAlert(id);
      loadAdminData();
      addManualNotification(
        '⚠️ Alert Deactivated',
        'Warning broadcast has been retired.',
        'INFO'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to deactivate alert.");
    }
  };

  // Manual SOS Assignment
  const handleAssignVolunteer = async (sosId, volunteerId) => {
    if (!volunteerId) return;
    try {
      await sosAPI.adminAssignSos(sosId, volunteerId);
      loadAdminData();
      addManualNotification(
        '🔗 Rescuer Assigned',
        'SOS mission linked successfully to selected volunteer.',
        'SUCCESS'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to assign volunteer.");
    }
  };

  // Volunteer Verification
  const handleVerifyVolunteer = async (volunteerId, status) => {
    try {
      await adminAPI.verifyVolunteer(volunteerId, status);
      loadAdminData();
      addManualNotification(
        '👤 Volunteer Verified',
        `Personnel credentials marked as ${status}.`,
        'SUCCESS'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to update verification status.");
    }
  };

  // Clear filters
  const handleClearFilters = () => {
    setFilterLocation('');
    setFilterDisasterType('ALL');
    setFilterSeverity('ALL');
    setFilterStatus('ALL');
    setFilterDateStart('');
    setFilterDateEnd('');
  };

  // Filter processing
  const filteredAlerts = alerts.filter(a => {
    if (filterDisasterType !== 'ALL' && a.disaster_type !== filterDisasterType) return false;
    if (filterSeverity !== 'ALL' && a.severity !== filterSeverity) return false;
    if (filterLocation && !a.title.toLowerCase().includes(filterLocation.toLowerCase()) && !a.description.toLowerCase().includes(filterLocation.toLowerCase())) return false;
    if (filterDateStart && new Date(a.created_at) < new Date(filterDateStart)) return false;
    if (filterDateEnd && new Date(a.created_at) > new Date(filterDateEnd)) return false;
    return true;
  });

  const filteredSosRequests = sosRequests.filter(s => {
    if (filterStatus !== 'ALL' && s.status !== filterStatus) return false;
    if (filterLocation && !s.description.toLowerCase().includes(filterLocation.toLowerCase()) && !(s.citizen?.full_name || '').toLowerCase().includes(filterLocation.toLowerCase())) return false;
    if (filterDateStart && new Date(s.created_at) < new Date(filterDateStart)) return false;
    if (filterDateEnd && new Date(s.created_at) > new Date(filterDateEnd)) return false;
    return true;
  });

  const filteredVolunteers = volunteers.filter(v => {
    if (filterLocation && !v.full_name.toLowerCase().includes(filterLocation.toLowerCase()) && !v.skills.toLowerCase().includes(filterLocation.toLowerCase())) return false;
    return true;
  });

  const filteredShelters = shelters.filter(s => {
    if (filterLocation && !s.name.toLowerCase().includes(filterLocation.toLowerCase()) && !s.address.toLowerCase().includes(filterLocation.toLowerCase())) return false;
    return true;
  });

  // KPI Calculations based on filtered lists
  const activeDisastersCount = filteredAlerts.filter(a => a.status === 'ACTIVE').length;
  const activeSosCount = filteredSosRequests.filter(s => s.status !== 'RESCUED' && s.status !== 'CANCELLED').length;
  const availableVolunteersCount = filteredVolunteers.filter(v => v.availability === 'AVAILABLE' && v.verification_status === 'APPROVED').length;
  const activeSheltersCount = filteredShelters.length;
  const rescuedCount = filteredSosRequests.filter(s => s.status === 'RESCUED').length;
  const assistanceCount = filteredSosRequests.filter(s => s.status === 'PENDING').length;

  // Chart Data: Disasters by type
  const getDisastersByType = () => {
    const counts = { FLOOD: 0, CYCLONE: 0, EARTHQUAKE: 0, LANDSLIDE: 0, EMERGENCY: 0 };
    filteredAlerts.forEach(a => {
      if (counts[a.disaster_type] !== undefined) counts[a.disaster_type]++;
    });
    return Object.keys(counts).map(key => ({ label: key, value: counts[key] }));
  };

  // Chart Data: SOS requests by status
  const getSosByStatus = () => {
    const counts = { PENDING: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESCUED: 0, CANCELLED: 0 };
    filteredSosRequests.forEach(s => {
      if (counts[s.status] !== undefined) counts[s.status]++;
    });
    return Object.keys(counts).map(key => ({ label: key, value: counts[key] }));
  };

  // Chart Data: Volunteer Response Time trend line (averaging resolved times or default curve)
  const getResponseTimeTrend = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const resolvedReqs = filteredSosRequests.filter(s => s.resolved_at && s.created_at);
    
    if (resolvedReqs.length === 0) {
      return [
        { label: 'Mon', value: 2.1 },
        { label: 'Tue', value: 1.7 },
        { label: 'Wed', value: 2.4 },
        { label: 'Thu', value: 1.5 },
        { label: 'Fri', value: 1.1 },
        { label: 'Sat', value: 1.8 },
        { label: 'Sun', value: 1.3 }
      ];
    }

    const totalsByDay = {};
    const countsByDay = {};
    days.forEach(d => { totalsByDay[d] = 0; countsByDay[d] = 0; });

    resolvedReqs.forEach(s => {
      const dayName = new Date(s.created_at).toLocaleDateString('en-US', { weekday: 'short' });
      const diffHrs = (new Date(s.resolved_at) - new Date(s.created_at)) / (1000 * 60 * 60);
      if (totalsByDay[dayName] !== undefined) {
        totalsByDay[dayName] += diffHrs;
        countsByDay[dayName] += 1;
      }
    });

    return days.map(d => ({
      label: d,
      value: countsByDay[d] > 0 ? parseFloat((totalsByDay[d] / countsByDay[d]).toFixed(1)) : 1.5
    }));
  };

  // Chart Data: Rescue Statistics (Tiers comparison)
  const getRescueStatsBySeverity = () => {
    const tiers = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const alertsCounts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    const rescuedCounts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };

    filteredAlerts.forEach(a => {
      if (alertsCounts[a.severity] !== undefined) alertsCounts[a.severity]++;
    });

    // Match SOS coordinates with active alert regions to approximate severity
    filteredSosRequests.forEach(s => {
      if (s.status === 'RESCUED') {
        // Fallback: check if inside radius of an alert
        const matchedAlert = filteredAlerts.find(a => {
          const radius = a.affected_radius !== undefined ? a.affected_radius : a.radius_km;
          const R = 6371; // earth radius
          const dLat = (s.latitude - a.latitude) * Math.PI / 180;
          const dLon = (s.longitude - a.longitude) * Math.PI / 180;
          const lat1 = a.latitude * Math.PI / 180;
          const lat2 = s.latitude * Math.PI / 180;
          const val = Math.sin(dLat/2) * Math.sin(dLat/2) +
                      Math.sin(dLon/2) * Math.sin(dLon/2) * Math.cos(lat1) * Math.cos(lat2);
          const c = 2 * Math.atan2(Math.sqrt(val), Math.sqrt(1-val));
          return (R * c) <= (radius || 15);
        });
        const sev = matchedAlert ? matchedAlert.severity : 'MEDIUM';
        if (rescuedCounts[sev] !== undefined) rescuedCounts[sev]++;
      }
    });

    return tiers.map(t => ({
      tier: t,
      warnings: alertsCounts[t],
      rescued: rescuedCounts[t]
    }));
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white leading-tight">
            Central Emergency Command Center
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Unified dashboard for disaster warning declaration, rescue dispatch supervision, and resource analytics.
          </p>
        </div>
        <button
          onClick={() => loadAdminData()}
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-4 py-2.5 rounded-lg cursor-pointer transition-colors"
        >
          Refresh Live Feeds
        </button>
      </div>

      {/* Filters Command Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
          <span className="text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
            <SlidersHorizontal className="h-4 w-4 text-emerald-400" />
            Interactive Search Filters
          </span>
          <button 
            onClick={handleClearFilters}
            className="text-[10px] text-slate-500 hover:text-slate-300 font-black cursor-pointer uppercase"
          >
            Clear Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
          {/* Location search */}
          <div className="md:col-span-2">
            <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Search Keywords</label>
            <div className="relative flex items-center bg-slate-950 border border-slate-850 rounded-xl overflow-hidden focus-within:border-emerald-500">
              <input
                type="text"
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                placeholder="Name, area, keywords..."
                className="w-full text-white text-xs bg-transparent py-2 pl-3 pr-8 outline-none"
              />
              <Search className="absolute right-2.5 h-3.5 w-3.5 text-slate-500" />
            </div>
          </div>

          {/* Type selector */}
          <div>
            <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Disaster Type</label>
            <select
              value={filterDisasterType}
              onChange={(e) => setFilterDisasterType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 text-white text-xs py-2 px-2.5 rounded-xl outline-none"
            >
              <option value="ALL">ALL TYPES</option>
              <option value="FLOOD">FLOOD</option>
              <option value="CYCLONE">CYCLONE</option>
              <option value="EARTHQUAKE">EARTHQUAKE</option>
              <option value="LANDSLIDE">LANDSLIDE</option>
              <option value="EMERGENCY">EMERGENCY</option>
            </select>
          </div>

          {/* Severity selector */}
          <div>
            <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Severity</label>
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 text-white text-xs py-2 px-2.5 rounded-xl outline-none"
            >
              <option value="ALL">ALL SEVERITIES</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>

          {/* Status selector */}
          <div>
            <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Rescue Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 text-white text-xs py-2 px-2.5 rounded-xl outline-none"
            >
              <option value="ALL">ALL STATUSES</option>
              <option value="PENDING">PENDING</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESCUED">RESCUED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          {/* Date Selector */}
          <div>
            <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Date Threshold</label>
            <input
              type="date"
              value={filterDateStart}
              onChange={(e) => setFilterDateStart(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 text-white text-[11px] py-1.5 px-2 rounded-xl outline-none"
            />
          </div>
        </div>
      </div>

      {/* KPI Metrics Board */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <ShieldAlert className="h-6 w-6 text-red-500 shrink-0" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Active Alerts</span>
            <p className="text-white text-lg font-black mt-0.5">{activeDisastersCount}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="h-6 w-6 text-amber-500 shrink-0" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Active SOS</span>
            <p className="text-white text-lg font-black mt-0.5">{activeSosCount}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <Users className="h-6 w-6 text-emerald-400 shrink-0" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Available Vols</span>
            <p className="text-white text-lg font-black mt-0.5">{availableVolunteersCount}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <Award className="h-6 w-6 text-blue-400 shrink-0" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Active Shelters</span>
            <p className="text-white text-lg font-black mt-0.5">{activeSheltersCount}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-500 shrink-0" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Rescued Reqs</span>
            <p className="text-white text-lg font-black mt-0.5">{rescuedCount}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
          <Info className="h-6 w-6 text-orange-400 shrink-0" />
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold">Awaiting Help</span>
            <p className="text-white text-lg font-black mt-0.5">{assistanceCount}</p>
          </div>
        </div>
      </div>

      {/* Unified Disaster Command Map */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 min-h-[450px] lg:min-h-[500px] shadow-lg flex flex-col">
        <div className="flex justify-between items-center mb-3">
          <span className="text-white text-sm font-bold flex items-center gap-1.5">
            <Map className="h-4 w-4 text-red-500 animate-pulse" />
            Central Emergency Command Map Overlay
          </span>
          <span className="text-[10px] text-slate-500">Double click map to declare warning coordinates</span>
        </div>
        <div className="flex-1 w-full relative">
          <DisasterMap
            center={location ? [location.latitude, location.longitude] : null}
            alerts={filteredAlerts.filter(a => a.status === 'ACTIVE')}
            shelters={filteredShelters}
            sosRequests={filteredSosRequests.map(s => ({
              id: s.id,
              latitude: s.latitude,
              longitude: s.longitude,
              description: s.description,
              status: s.status,
              citizen_name: s.citizen?.full_name,
              citizen_phone: s.citizen?.phone
            }))}
            facilities={[]}
            onMapDoubleClick={handleMapCoordinateSelect}
          />
        </div>
      </div>

      {/* SVG Analytics Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Chart 1: Disasters by type (Horizontal bars) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <h3 className="text-white font-extrabold text-xs mb-3">🔥 Disasters By Type</h3>
          <div className="space-y-2">
            {getDisastersByType().map(item => {
              const maxVal = Math.max(1, ...getDisastersByType().map(i => i.value));
              const pct = (item.value / maxVal) * 100;
              return (
                <div key={item.label} className="text-xs">
                  <div className="flex justify-between text-slate-400 font-bold text-[10px] mb-0.5">
                    <span>{item.label}</span>
                    <span className="text-white font-extrabold">{item.value}</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-850">
                    <div 
                      className="bg-gradient-to-r from-red-500 to-orange-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: SOS Requests by status (Donut segmentation/radial progress list) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <h3 className="text-white font-extrabold text-xs mb-3">🆘 SOS Requests Status</h3>
          <div className="space-y-2">
            {getSosByStatus().map(item => {
              const total = Math.max(1, filteredSosRequests.length);
              const pct = (item.value / total) * 100;
              const getColor = (lbl) => {
                if (lbl === 'PENDING') return 'from-red-600 to-red-400';
                if (lbl === 'ASSIGNED') return 'from-amber-600 to-amber-400';
                if (lbl === 'IN_PROGRESS') return 'from-blue-600 to-blue-400';
                if (lbl === 'RESCUED') return 'from-emerald-600 to-emerald-400';
                return 'from-slate-600 to-slate-400';
              };
              return (
                <div key={item.label} className="text-xs">
                  <div className="flex justify-between text-slate-400 font-bold text-[10px] mb-0.5">
                    <span>{item.label}</span>
                    <span className="text-white font-extrabold">{item.value} ({Math.round(pct)}%)</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-850">
                    <div 
                      className={`bg-gradient-to-r ${getColor(item.label)} h-full rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 3: Volunteer Response Time (SVG Area Chart) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <div>
            <h3 className="text-white font-extrabold text-xs mb-0.5">⏱️ Average Response Time</h3>
            <span className="text-[10px] text-slate-500 font-bold">Trend curve over week (hours)</span>
          </div>
          
          <div className="h-28 w-full mt-3 flex items-center justify-center">
            {(() => {
              const data = getResponseTimeTrend();
              const points = data.map((d, i) => `${20 + i * 38},${90 - Math.min(4, d.value) * 18}`).join(' ');
              const fillPoints = `20,95 ${points} ${20 + (data.length - 1) * 38},95`;
              return (
                <svg className="w-full h-full" viewBox="0 0 280 100">
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  
                  {/* Grid Lines */}
                  <line x1="20" y1="18" x2="260" y2="18" stroke="#1e293b" strokeWidth="1" strokeDasharray="3" />
                  <line x1="20" y1="54" x2="260" y2="54" stroke="#1e293b" strokeWidth="1" strokeDasharray="3" />
                  <line x1="20" y1="90" x2="260" y2="90" stroke="#334155" strokeWidth="1" />

                  {/* Gradient Fill */}
                  <polygon points={fillPoints} fill="url(#areaGrad)" />

                  {/* Trend line */}
                  <polyline points={points} fill="none" stroke="#3b82f6" strokeWidth="2.5" />

                  {/* Data Point Markers */}
                  {data.map((d, i) => (
                    <circle 
                      key={i} 
                      cx={20 + i * 38} 
                      cy={90 - Math.min(4, d.value) * 18} 
                      r="3.5" 
                      fill="#ffffff" 
                      stroke="#3b82f6" 
                      strokeWidth="2" 
                    />
                  ))}

                  {/* X Axis Labels */}
                  {data.map((d, i) => (
                    <text 
                      key={i} 
                      x={20 + i * 38} 
                      y="99" 
                      fill="#64748b" 
                      fontSize="8" 
                      textAnchor="middle" 
                      fontWeight="bold"
                    >
                      {d.label}
                    </text>
                  ))}
                </svg>
              );
            })()}
          </div>
        </div>

        {/* Chart 4: Rescue statistics by Severity tier (Vertical bars) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <div>
            <h3 className="text-white font-extrabold text-xs mb-0.5">📊 Alert Severity Impact</h3>
            <span className="text-[10px] text-slate-500 font-bold">Warnings (Red) vs Rescues (Green)</span>
          </div>

          <div className="h-28 w-full mt-3 flex items-center justify-center">
            {(() => {
              const data = getRescueStatsBySeverity();
              const maxVal = Math.max(1, ...data.flatMap(d => [d.warnings, d.rescued]));
              return (
                <svg className="w-full h-full" viewBox="0 0 280 100">
                  <line x1="20" y1="90" x2="260" y2="90" stroke="#334155" strokeWidth="1" />
                  
                  {data.map((d, i) => {
                    const xCoord = 40 + i * 55;
                    const wHeight = (d.warnings / maxVal) * 75;
                    const rHeight = (d.rescued / maxVal) * 75;
                    return (
                      <g key={d.tier}>
                        {/* Warnings bar (red) */}
                        <rect 
                          x={xCoord} 
                          y={90 - wHeight} 
                          width="12" 
                          height={wHeight} 
                          fill="#ef4444" 
                          rx="2"
                        />
                        {/* Rescued bar (green) */}
                        <rect 
                          x={xCoord + 14} 
                          y={90 - rHeight} 
                          width="12" 
                          height={rHeight} 
                          fill="#10b981" 
                          rx="2"
                        />
                        {/* X-axis Label */}
                        <text 
                          x={xCoord + 13} 
                          y="99" 
                          fill="#64748b" 
                          fontSize="7" 
                          textAnchor="middle" 
                          fontWeight="black"
                        >
                          {d.tier.substring(0, 4)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              );
            })()}
          </div>
        </div>

      </div>

      {/* Main Operations Desk layout: Warning Publishers vs Searchable Directory Indexes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Warning Form Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg h-max">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-white font-extrabold text-sm flex items-center gap-2">
              <Plus className="h-4 w-4 text-orange-500" />
              Publish Warning Broadcast
            </h3>
            <button 
              onClick={() => setAlertFormOpen(!alertFormOpen)}
              className="text-[10px] text-orange-400 font-bold hover:underline"
            >
              {alertFormOpen ? 'Collapse Form' : 'Expand Form'}
            </button>
          </div>
          
          {(alertFormOpen || !newAlert.latitude) && (
            <form onSubmit={handleCreateAlert} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Alert Title
                </label>
                <input
                  type="text" required
                  value={newAlert.title}
                  onChange={(e) => setNewAlert(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Critical Reservoir Flooding"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-red-500 text-white py-2 px-3 rounded-lg outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Warning description
                </label>
                <textarea
                  rows="2" required
                  value={newAlert.description}
                  onChange={(e) => setNewAlert(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Move to higher floors immediately..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-red-500 text-white py-2 px-3 rounded-lg outline-none resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Disaster Type
                  </label>
                  <select
                    value={newAlert.disaster_type}
                    onChange={(e) => setNewAlert(prev => ({ ...prev, disaster_type: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-red-500 text-white py-2 px-2 rounded-lg outline-none"
                  >
                    <option value="FLOOD">FLOOD</option>
                    <option value="CYCLONE">CYCLONE</option>
                    <option value="EARTHQUAKE">EARTHQUAKE</option>
                    <option value="LANDSLIDE">LANDSLIDE</option>
                    <option value="EMERGENCY">EMERGENCY</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Severity Level
                  </label>
                  <select
                    value={newAlert.severity}
                    onChange={(e) => setNewAlert(prev => ({ ...prev, severity: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-red-500 text-white py-2 px-2 rounded-lg outline-none"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Latitude
                  </label>
                  <input
                    type="number" step="any" required
                    value={newAlert.latitude}
                    onChange={(e) => setNewAlert(prev => ({ ...prev, latitude: e.target.value }))}
                    placeholder="e.g., 12.9716"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-red-500 text-white py-2 px-3 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Longitude
                  </label>
                  <input
                    type="number" step="any" required
                    value={newAlert.longitude}
                    onChange={(e) => setNewAlert(prev => ({ ...prev, longitude: e.target.value }))}
                    placeholder="e.g., 77.5946"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-red-500 text-white py-2 px-3 rounded-lg outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Affecting Radius (km)
                </label>
                <input
                  type="number" required
                  value={newAlert.radius_km}
                  onChange={(e) => setNewAlert(prev => ({ ...prev, radius_km: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-red-500 text-white py-2 px-3 rounded-lg outline-none"
                />
              </div>
              
              <button
                type="submit"
                disabled={alertLoading}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-extrabold py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                {alertLoading ? 'Publishing Warnings...' : 'Declare Emergency Warning'}
              </button>
            </form>
          )}
          
          <p className="text-[9px] text-slate-500 mt-2 text-center">
            💡 Tip: Double click on the Map area to auto-populate coordinates.
          </p>
        </div>

        {/* Tabbed Interactive Directories */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between min-h-[450px]">
          
          <div>
            {/* Tabs Header */}
            <div className="flex border-b border-slate-850 pb-2 mb-3 gap-2 overflow-x-auto">
              {[
                { key: 'alerts', label: `🚨 Alerts (${filteredAlerts.length})` },
                { key: 'sos', label: `🆘 SOS (${filteredSosRequests.length})` },
                { key: 'volunteers', label: `👥 Volunteers (${filteredVolunteers.length})` },
                { key: 'shelters', label: `🏠 Shelters (${filteredShelters.length})` }
              ].map(t => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`text-[11px] font-black px-3 py-1.5 rounded-lg uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                    activeTab === t.key ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab Contents: Alerts */}
            {activeTab === 'alerts' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 text-slate-500 text-[10px] font-black uppercase">
                      <th className="py-2.5 px-2">Title</th>
                      <th className="py-2.5 px-2">Type</th>
                      <th className="py-2.5 px-2">Severity</th>
                      <th className="py-2.5 px-2">Radius</th>
                      <th className="py-2.5 px-2">Created</th>
                      <th className="py-2.5 px-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAlerts.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center text-slate-500 py-8 italic">No alerts match active filters.</td>
                      </tr>
                    ) : (
                      filteredAlerts.map(a => (
                        <tr key={a.id} className="border-b border-slate-850 hover:bg-slate-950/40 transition-colors text-slate-300">
                          <td className="py-2.5 px-2 font-bold text-white max-w-[120px] truncate">{a.title}</td>
                          <td className="py-2.5 px-2 font-bold text-slate-400">{a.disaster_type}</td>
                          <td className="py-2.5 px-2">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              a.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400' :
                              a.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400' :
                              'bg-amber-500/20 text-amber-400'
                            }`}>
                              {a.severity}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 font-mono text-[10px]">{a.affected_radius !== undefined ? a.affected_radius : a.radius_km} km</td>
                          <td className="py-2.5 px-2 text-[10px] text-slate-500">{new Date(a.created_at).toLocaleDateString()}</td>
                          <td className="py-2.5 px-2 text-right">
                            {a.status === 'ACTIVE' ? (
                              <button
                                onClick={() => handleDeactivateAlert(a.id)}
                                className="text-red-500 hover:text-red-400 font-bold p-1"
                                title="Deactivate warning"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-600 font-black uppercase">RETIRED</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab Contents: SOS Requests */}
            {activeTab === 'sos' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 text-slate-500 text-[10px] font-black uppercase">
                      <th className="py-2.5 px-2">Citizen</th>
                      <th className="py-2.5 px-2">Message</th>
                      <th className="py-2.5 px-2">Time</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2">Rescuer</th>
                      <th className="py-2.5 px-2 text-right">Dispatch Control</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSosRequests.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center text-slate-500 py-8 italic">No SOS requests match active filters.</td>
                      </tr>
                    ) : (
                      filteredSosRequests.map(sos => (
                        <tr key={sos.id} className="border-b border-slate-850 hover:bg-slate-950/40 transition-colors text-slate-300">
                          <td className="py-2.5 px-2 font-bold text-white">
                            <div>{sos.citizen?.full_name || 'Citizen'}</div>
                            <div className="text-[9px] text-slate-500 font-mono mt-0.5">{sos.citizen?.phone}</div>
                          </td>
                          <td className="py-2.5 px-2 max-w-[140px] truncate text-slate-400 italic">"{sos.description}"</td>
                          <td className="py-2.5 px-2 text-[10px] text-slate-500">{new Date(sos.created_at).toLocaleTimeString()}</td>
                          <td className="py-2.5 px-2">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              sos.status === 'PENDING' ? 'bg-red-500/20 text-red-400 animate-pulse' :
                              sos.status === 'ASSIGNED' ? 'bg-amber-500/20 text-amber-400' :
                              sos.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-emerald-500/20 text-emerald-400'
                            }`}>
                              {sos.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-400 font-medium">
                            {sos.volunteer?.full_name || <span className="text-slate-600 text-[10px]">Unassigned</span>}
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            {sos.status === 'PENDING' ? (
                              <select
                                onChange={(e) => handleAssignVolunteer(sos.id, e.target.value)}
                                className="bg-slate-950 border border-slate-800 text-white text-[10px] py-1 px-1.5 rounded outline-none w-32 cursor-pointer"
                                defaultValue=""
                              >
                                <option value="" disabled>Dispatch...</option>
                                {volunteers
                                  .filter(v => v.availability === 'AVAILABLE' && v.verification_status === 'APPROVED')
                                  .map(v => (
                                    <option key={v.id} value={v.id}>
                                      {v.full_name} ({v.skills})
                                    </option>
                                  ))
                                }
                              </select>
                            ) : (
                              <span className="text-[10px] text-slate-600 font-bold uppercase">DISPATCHED</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab Contents: Volunteers */}
            {activeTab === 'volunteers' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 text-slate-500 text-[10px] font-black uppercase">
                      <th className="py-2.5 px-2">Rescuer</th>
                      <th className="py-2.5 px-2">Skills</th>
                      <th className="py-2.5 px-2">Availability</th>
                      <th className="py-2.5 px-2">Verification</th>
                      <th className="py-2.5 px-2 text-right">Verify Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVolunteers.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center text-slate-500 py-8 italic">No volunteers match active filters.</td>
                      </tr>
                    ) : (
                      filteredVolunteers.map(v => (
                        <tr key={v.id} className="border-b border-slate-850 hover:bg-slate-950/40 transition-colors text-slate-300">
                          <td className="py-2.5 px-2 font-bold text-white">
                            <div>{v.full_name}</div>
                            <div className="text-[9px] text-slate-500 font-mono mt-0.5">{v.phone}</div>
                          </td>
                          <td className="py-2.5 px-2 text-slate-400 font-bold text-[10px]">{v.skills}</td>
                          <td className="py-2.5 px-2 font-medium">
                            <span className={v.availability === 'AVAILABLE' ? 'text-emerald-400' : v.availability === 'BUSY' ? 'text-amber-400' : 'text-slate-500'}>
                              ● {v.availability}
                            </span>
                          </td>
                          <td className="py-2.5 px-2">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              v.verification_status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400' :
                              v.verification_status === 'REJECTED' ? 'bg-red-500/20 text-red-400' :
                              'bg-amber-500/20 text-amber-400'
                            }`}>
                              {v.verification_status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            {v.verification_status === 'PENDING' ? (
                              <div className="flex gap-1 justify-end">
                                <button
                                  onClick={() => handleVerifyVolunteer(v.id, 'APPROVED')}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] px-2 py-1 rounded cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleVerifyVolunteer(v.id, 'REJECTED')}
                                  className="bg-red-600 hover:bg-red-700 text-white font-extrabold text-[10px] px-2 py-1 rounded cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleVerifyVolunteer(v.id, v.verification_status === 'APPROVED' ? 'REJECTED' : 'APPROVED')}
                                className="text-[10px] text-slate-500 hover:text-slate-300 font-black cursor-pointer uppercase"
                              >
                                Toggle
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab Contents: Shelters */}
            {activeTab === 'shelters' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 text-slate-500 text-[10px] font-black uppercase">
                      <th className="py-2.5 px-2">Shelter Name</th>
                      <th className="py-2.5 px-2">Address</th>
                      <th className="py-2.5 px-2">Occupancy & Capacity</th>
                      <th className="py-2.5 px-2">Contact</th>
                      <th className="py-2.5 px-2 text-right">Navigation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredShelters.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center text-slate-500 py-8 italic">No shelters match active filters.</td>
                      </tr>
                    ) : (
                      filteredShelters.map(s => {
                        const occupancyPct = (s.current_occupancy / s.capacity) * 100;
                        return (
                          <tr key={s.id} className="border-b border-slate-850 hover:bg-slate-950/40 transition-colors text-slate-300">
                            <td className="py-2.5 px-2 font-bold text-white">{s.name}</td>
                            <td className="py-2.5 px-2 text-slate-400 text-[10px] max-w-[130px] truncate">{s.address}</td>
                            <td className="py-2.5 px-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-[10px] shrink-0">{s.current_occupancy} / {s.capacity}</span>
                                <div className="w-20 bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-850">
                                  <div 
                                    className={`h-full rounded-full ${occupancyPct > 85 ? 'bg-red-500' : 'bg-emerald-500'}`}
                                    style={{ width: `${Math.min(100, occupancyPct)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 font-mono text-[10px]">{s.contact_phone}</td>
                            <td className="py-2.5 px-2 text-right">
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-orange-400 font-bold hover:underline flex items-center gap-0.5 justify-end"
                              >
                                <Navigation className="h-3 w-3" />
                                <span>Directions</span>
                              </a>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};

export default AdminDashboard;
