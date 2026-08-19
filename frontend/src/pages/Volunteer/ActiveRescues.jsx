import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { sosAPI } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { 
  HeartHandshake, Phone, Navigation, CheckCircle2, 
  XCircle, MapPin, MessageSquare, ShieldAlert 
} from 'lucide-react';

const ActiveRescues = () => {
  const { location } = useAuth();
  const { addManualNotification } = useSocket();
  const navigate = useNavigate();

  const [activeRescue, setActiveRescue] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadActiveRescue = async () => {
    setLoading(true);
    try {
      const myRescues = await sosAPI.getMyRescues();
      // Find the one that is currently ASSIGNED
      const assigned = myRescues.find(r => r.status === 'ASSIGNED');
      setActiveRescue(assigned || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActiveRescue();
  }, []);

  const handleResolve = async (statusOption) => {
    if (!activeRescue) return;
    if (!window.confirm(`Mark this rescue mission as ${statusOption}?`)) return;

    try {
      await sosAPI.updateSosStatus(activeRescue.id, statusOption);
      addManualNotification(
        '🎉 Mission Complete',
        `Rescue request marked as ${statusOption}.`,
        'SUCCESS'
      );
      navigate('/');
    } catch (err) {
      console.error(err);
      alert("Error resolving rescue task.");
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-500 text-sm">Loading active mission status...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-black text-white leading-tight flex items-center justify-center gap-2">
          <HeartHandshake className="h-8 w-8 text-red-500" />
          Active Rescue Operations
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Review victim status, contact logs, and coordinates for your active dispatch mission.
        </p>
      </div>

      {activeRescue ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-red-500/20 text-red-400 text-[10px] font-black px-3 py-1 uppercase rounded-bl-xl tracking-wider animate-pulse">
            DISPATCH ACTIVE
          </div>

          <div className="border-b border-slate-800 pb-4">
            <span className="text-slate-500 text-[10px] uppercase font-bold">Assigned Emergency Coords</span>
            <div className="flex items-center gap-1.5 mt-1 text-slate-300 text-xs">
              <MapPin className="h-4 w-4 text-blue-400 shrink-0" />
              <span>
                Lat: <strong>{activeRescue.latitude.toFixed(6)}</strong>, Lon: <strong>{activeRescue.longitude.toFixed(6)}</strong>
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-slate-950/60 border border-slate-850 rounded-xl">
              <span className="text-slate-500 text-[10px] block font-bold">INCIDENT DESCRIPTION:</span>
              <p className="text-slate-100 text-xs italic font-medium mt-1 leading-relaxed">
                "{activeRescue.description}"
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950/40 p-4 border border-slate-850 rounded-xl">
              <div>
                <span className="text-slate-500 text-[10px] block font-bold">CITIZEN NAME:</span>
                <strong className="text-slate-200 text-xs">{activeRescue.citizen?.full_name || 'Citizen'}</strong>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block font-bold">CONTACT PHONE:</span>
                <a 
                  href={`tel:${activeRescue.citizen?.phone}`} 
                  className="text-orange-400 font-extrabold hover:underline text-xs flex items-center gap-1 mt-0.5"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{activeRescue.citizen?.phone || 'N/A'}</span>
                </a>
              </div>
            </div>

            <div className="flex gap-3">
              <a 
                href={`https://www.google.com/maps/dir/?api=1&destination=${activeRescue.latitude},${activeRescue.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-center flex items-center justify-center gap-1.5 shadow"
              >
                <Navigation className="h-4.5 w-4.5" />
                <span>Get Driving Route Directions</span>
              </a>
            </div>

            <div className="border-t border-slate-850 pt-5 flex gap-3">
              <button
                onClick={() => handleResolve('COMPLETED')}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>Mark Mission Completed</span>
              </button>
              <button
                onClick={() => handleResolve('CANCELLED')}
                className="flex-1 bg-slate-850 hover:bg-slate-800 text-slate-300 font-bold py-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="h-5 w-5" />
                <span>Cancel Mission</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-xs">
          <CheckCircle2 className="h-10 w-10 text-slate-700 mx-auto mb-3" />
          <p className="mb-4">You have no active rescue mission assigned right now.</p>
          <button
            onClick={() => navigate('/')}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            Go to Radar Map to Accept Calls
          </button>
        </div>
      )}
    </div>
  );
};

export default ActiveRescues
