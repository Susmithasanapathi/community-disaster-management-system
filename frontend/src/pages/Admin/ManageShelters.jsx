import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { sheltersAPI } from '../../services/api';
import { 
  Plus, Trash2, Home, CheckCircle, MapPin, Phone, 
  ChevronRight, Users, Shield, UserPlus, ToggleLeft, ToggleRight 
} from 'lucide-react';

const ManageShelters = () => {
  const { location } = useAuth();
  const { addManualNotification } = useSocket();

  const [shelters, setShelters] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: '',
    address: '',
    latitude: '',
    longitude: '',
    capacity: '',
    contact_phone: ''
  });
  const [formOpen, setFormOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const loadShelters = async () => {
    setLoading(true);
    try {
      const lat = location?.latitude || 12.9716;
      const lon = location?.longitude || 77.5946;
      const data = await sheltersAPI.getShelters(lat, lon, 500); // broad search
      setShelters(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShelters();
  }, [location]);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const payload = {
        name: form.name,
        address: form.address,
        latitude: parseFloat(form.latitude),
        longitude: parseFloat(form.longitude),
        capacity: parseInt(form.capacity),
        contact_phone: form.contact_phone,
        current_occupancy: 0
      };

      await sheltersAPI.createShelter(payload);
      
      setForm({
        name: '',
        address: '',
        latitude: '',
        longitude: '',
        capacity: '',
        contact_phone: ''
      });
      setFormOpen(false);
      loadShelters();
      addManualNotification(
        '🏠 Safe Shelter Created',
        'New emergency shelter successfully cataloged in the evacuation matrix.',
        'SUCCESS'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to create shelter. Please verify GPS coordinates and fields.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeactivate = async (id, currentActive) => {
    try {
      await sheltersAPI.updateShelter(id, { active: !currentActive });
      loadShelters();
      addManualNotification(
        '🏠 Shelter Updated',
        `Shelter status toggled successfully.`,
        'INFO'
      );
    } catch (err) {
      console.error(err);
      alert("Failed to update status.");
    }
  };

  const handleOccupancyChange = async (id, currentVal, change, capacity) => {
    const newVal = currentVal + change;
    if (newVal < 0 || newVal > capacity) return;
    
    try {
      await sheltersAPI.updateOccupancy(id, newVal);
      // Fast updates locally
      setShelters(prev => prev.map(s => s.id === id ? { ...s, current_occupancy: newVal } : s));
    } catch (err) {
      console.error(err);
      alert("Error updating occupancy.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-black text-white leading-tight flex items-center gap-2">
            <Home className="h-8 w-8 text-orange-400 shrink-0" />
            Manage Evacuation Shelters
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Map out official safe shelters, configure occupancy caps, and broadcast logistics data to citizens.
          </p>
        </div>
        <button
          onClick={() => setFormOpen(!formOpen)}
          className="bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>Register New Shelter</span>
        </button>
      </div>

      {/* Grid: Create form vs list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form panel */}
        {formOpen && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg h-max animate-fadeIn">
            <h3 className="text-white font-extrabold text-sm mb-3">Register Safe Zone Hub</h3>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Shelter Name
                </label>
                <input
                  type="text" required name="name"
                  value={form.name} onChange={handleChange}
                  placeholder="e.g., Stadium Evacuation Shelter"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 text-white py-2 px-3 rounded-lg outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Physical Address
                </label>
                <textarea
                  rows="2" required name="address"
                  value={form.address} onChange={handleChange}
                  placeholder="Street, City details..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 text-white py-2 px-3 rounded-lg outline-none resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Latitude
                  </label>
                  <input
                    type="number" step="any" required name="latitude"
                    value={form.latitude} onChange={handleChange}
                    placeholder="e.g., 12.9716"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 text-white py-2 px-3 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Longitude
                  </label>
                  <input
                    type="number" step="any" required name="longitude"
                    value={form.longitude} onChange={handleChange}
                    placeholder="e.g., 77.5946"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 text-white py-2 px-3 rounded-lg outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Total Capacity
                  </label>
                  <input
                    type="number" required name="capacity"
                    value={form.capacity} onChange={handleChange}
                    placeholder="e.g., 400"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 text-white py-2 px-3 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text" required name="contact_phone"
                    value={form.contact_phone} onChange={handleChange}
                    placeholder="e.g., +91-9999"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 text-white py-2 px-3 rounded-lg outline-none"
                  />
                </div>
              </div>
              
              <div className="flex gap-2 pt-2">
                <button
                  type="button" onClick={() => setFormOpen(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit" disabled={formLoading}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-extrabold py-2.5 rounded-lg"
                >
                  {formLoading ? 'Submitting...' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Shelters List Panel */}
        <div className={`lg:col-span-2 space-y-4 ${!formOpen ? 'lg:col-span-3' : ''}`}>
          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">Loading shelter directories...</div>
          ) : shelters.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 text-xs">
              <Home className="h-10 w-10 text-slate-700 mx-auto mb-2" />
              <span>No emergency shelters logged in the database yet. Click "Register New Shelter" to add one.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shelters.map(s => (
                <div key={s.id} className={`p-4 bg-slate-900 border rounded-2xl shadow-lg relative ${s.active ? 'border-slate-800/80' : 'border-slate-800/20 opacity-50'}`}>
                  <div className="flex justify-between items-start gap-1">
                    <h4 className="text-slate-200 font-extrabold text-sm">{s.name}</h4>
                    <button
                      onClick={() => handleDeactivate(s.id, s.active)}
                      className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase cursor-pointer ${s.active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}
                      title={s.active ? "Click to Deactivate" : "Click to Activate"}
                    >
                      {s.active ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 flex items-start gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span>{s.address}</span>
                  </p>
                  
                  {/* Occupancy Manager */}
                  <div className="mt-4 border-t border-slate-800/80 pt-3 space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-400">Shelter Occupancy:</span>
                      <span className="text-white">{s.current_occupancy} <span className="text-slate-500">/ {s.capacity}</span></span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden">
                      <div 
                        className={`h-full ${s.current_occupancy / s.capacity > 0.85 ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, (s.current_occupancy / s.capacity) * 100)}%` }}
                      />
                    </div>
                    
                    {s.active && (
                      <div className="flex justify-between items-center pt-1 text-[10px] text-slate-400">
                        <span>Adjust Occupancy:</span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOccupancyChange(s.id, s.current_occupancy, -10, s.capacity)}
                            className="bg-slate-800 text-slate-200 px-2 py-1 rounded hover:bg-slate-700 cursor-pointer"
                          >
                            -10
                          </button>
                          <button
                            onClick={() => handleOccupancyChange(s.id, s.current_occupancy, -1, s.capacity)}
                            className="bg-slate-800 text-slate-200 px-2 py-1 rounded hover:bg-slate-700 cursor-pointer"
                          >
                            -1
                          </button>
                          <button
                            onClick={() => handleOccupancyChange(s.id, s.current_occupancy, 1, s.capacity)}
                            className="bg-slate-800 text-slate-200 px-2 py-1 rounded hover:bg-slate-700 cursor-pointer"
                          >
                            +1
                          </button>
                          <button
                            onClick={() => handleOccupancyChange(s.id, s.current_occupancy, 10, s.capacity)}
                            className="bg-slate-800 text-slate-200 px-2 py-1 rounded hover:bg-slate-700 cursor-pointer"
                          >
                            +10
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex justify-between items-center text-[10px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{s.contact_phone}</span>
                    </span>
                    <span className="text-[9px]">Coords: {s.latitude.toFixed(3)}, {s.longitude.toFixed(3)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageShelters;
