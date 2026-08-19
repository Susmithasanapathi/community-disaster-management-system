import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Compass, Search, Navigation } from 'lucide-react';

// Fix Leaflet marker icon asset path issue in Vite
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// 1. Create custom DivIcons with clean inline styles
const createCustomIcon = (color, svgContent) => {
  return new L.DivIcon({
    html: `<div style="background-color: ${color}; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 50%; border: 2px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.3);">${svgContent}</div>`,
    className: 'custom-leaflet-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18]
  });
};

const userIcon = new L.DivIcon({
  html: `<div class="relative flex h-6 w-6">
    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
    <span class="relative inline-flex rounded-full h-6 w-6 bg-blue-500 border-2 border-white shadow-md"></span>
  </div>`,
  className: 'user-pulse-icon',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const icons = {
  shelter: createCustomIcon('#10b981', '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'),
  hospital: createCustomIcon('#ef4444', '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 5v14"/><path d="M5 12h14"/></svg>'),
  police: createCustomIcon('#3b82f6', '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'),
  relief: createCustomIcon('#a855f7', '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>'), // Purple relief package box
  sos: createCustomIcon('#dc2626', '<svg class="animate-bounce" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'),
  alert: createCustomIcon('#f59e0b', '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>')
};

// Component to dynamically change map view center
const ChangeMapView = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
};

const DisasterMap = ({
  center,
  zoom = 13,
  alerts = [],
  shelters = [],
  facilities = [],
  sosRequests = [],
  onMapDoubleClick = null
}) => {
  const defaultCenter = center || [12.9716, 77.5946];
  const [mapCenter, setMapCenter] = useState(defaultCenter);

  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Sync center prop with local map center state
  useEffect(() => {
    if (center) {
      setMapCenter(center);
    }
  }, [center]);

  // Client-side search logic
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const q = searchQuery.toLowerCase();

    // Map shelters
    const matchedShelters = shelters.map(s => ({
      ...s,
      mapType: 'Shelter',
      label: s.name,
      color: 'text-emerald-400'
    }));

    // Map emergency facilities (Hospitals, Police, Relief)
    const matchedFacilities = facilities.map(f => ({
      ...f,
      mapType: f.type === 'RELIEF' ? 'Relief Center' : f.type,
      label: f.name,
      color: f.type === 'HOSPITAL' ? 'text-red-400' : f.type === 'POLICE' ? 'text-blue-400' : 'text-purple-400'
    }));

    // Map active alerts
    const matchedAlerts = alerts.map(a => ({
      ...a,
      mapType: 'Alert',
      label: a.title,
      color: 'text-amber-500'
    }));

    const allItems = [...matchedShelters, ...matchedFacilities, ...matchedAlerts];
    const filtered = allItems.filter(item => item.label.toLowerCase().includes(q)).slice(0, 5);
    setSearchResults(filtered);
  }, [searchQuery, shelters, facilities, alerts]);

  // Helper to determine circle colors by severity
  const getAlertColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'CRITICAL':
        return '#ef4444'; // Red
      case 'HIGH':
        return '#f97316'; // Orange
      case 'MEDIUM':
        return '#eab308'; // Yellow
      default:
        return '#3b82f6'; // Blue
    }
  };

  // Double click event handler on map
  const MapEvents = () => {
    const map = useMap();
    useEffect(() => {
      if (!onMapDoubleClick) return;
      
      const handleDblClick = (e) => {
        onMapDoubleClick(e.latlng.lat, e.latlng.lng);
      };

      map.on('dblclick', handleDblClick);
      return () => {
        map.off('dblclick', handleDblClick);
      };
    }, [map]);
    return null;
  };

  return (
    <div className="w-full h-full relative border border-slate-800 rounded-2xl overflow-hidden">
      
      {/* Search Input Control Overlay */}
      <div className="absolute top-3 left-12 z-[1000] max-w-xs w-60">
        <div className="relative flex items-center bg-slate-900/95 border border-slate-700/80 rounded-xl overflow-hidden shadow-lg focus-within:border-emerald-500">
          <input
            type="text"
            placeholder="Search map location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-white text-xs bg-transparent py-2.5 pl-3 pr-8 outline-none placeholder-slate-500"
          />
          <Search className="absolute right-2.5 h-4 w-4 text-slate-500" />
        </div>
        {searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto">
            {searchResults.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setMapCenter([item.latitude, item.longitude]);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="w-full text-left px-3 py-2 hover:bg-slate-800 border-b border-slate-800/80 last:border-b-0 text-slate-200 flex flex-col cursor-pointer transition-colors"
              >
                <span className="font-extrabold text-[11px] truncate">{item.label}</span>
                <span className={`text-[8px] font-black uppercase tracking-wider mt-0.5 ${item.color}`}>
                  {item.mapType}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recenter Button Control Overlay */}
      {center && (
        <button
          onClick={() => {
            setMapCenter(center);
          }}
          className="absolute bottom-3 left-3 z-[1000] bg-slate-900/95 hover:bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700/80 shadow-lg cursor-pointer flex items-center justify-center gap-1 text-[10px] font-extrabold transition-colors"
          title="Recenter Map on My Location"
        >
          <Compass className="h-4 w-4 text-blue-400" />
          <span>FIND ME</span>
        </button>
      )}

      <MapContainer
        center={mapCenter}
        zoom={zoom}
        doubleClickZoom={false}
        className="w-full h-full"
      >
        <ChangeMapView center={mapCenter} />
        <MapEvents />

        {/* Premium dark mode map tiles from CartoDB */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {/* 1. Citizen User Current Location Marker */}
        {center && (
          <Marker position={center} icon={userIcon}>
            <Popup>
              <div className="text-xs font-semibold p-1">Your Current GPS Location</div>
            </Popup>
          </Marker>
        )}

        {/* 2. Disaster Alerts Circles & Markers */}
        {alerts.map((alert) => {
          const radius = alert.affected_radius !== undefined ? alert.affected_radius : alert.radius_km;
          return (
            <React.Fragment key={alert.id}>
              {/* Disaster Zone Overlay */}
              <Circle
                center={[alert.latitude, alert.longitude]}
                radius={(radius || 0) * 1000} // Radius in meters
                pathOptions={{
                  color: getAlertColor(alert.severity),
                  fillColor: getAlertColor(alert.severity),
                  fillOpacity: 0.15,
                  weight: 2
                }}
              />
              <Marker position={[alert.latitude, alert.longitude]} icon={icons.alert}>
                <Popup>
                  <div className="p-2 max-w-[200px]">
                    <h3 className="font-extrabold text-sm text-amber-400 mb-1">{alert.title}</h3>
                    <span className="bg-red-500/20 text-red-300 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full uppercase">
                      {alert.severity} • {alert.disaster_type}
                    </span>
                    <p className="text-xs text-slate-300 mt-2">{alert.description}</p>
                    <span className="text-[10px] text-slate-500 block mt-2">Zone Radius: {radius}km</span>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}

        {/* 3. Safe Shelters */}
        {shelters.map((shelter) => (
          <Marker key={shelter.id} position={[shelter.latitude, shelter.longitude]} icon={icons.shelter}>
            <Popup>
              <div className="p-2 max-w-[220px]">
                <h3 className="font-extrabold text-sm text-emerald-400 mb-1">{shelter.name}</h3>
                <p className="text-xs text-slate-400 leading-tight mb-2">{shelter.address}</p>
                <div className="border-t border-slate-700/60 pt-2 flex flex-col gap-1 text-xs">
                  <span className="text-slate-300 font-medium">
                    Occupancy: <strong className="text-white">{shelter.current_occupancy}</strong> / {shelter.capacity}
                  </span>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className={`h-full ${shelter.current_occupancy / shelter.capacity > 0.85 ? 'bg-red-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, (shelter.current_occupancy / shelter.capacity) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1">📞 {shelter.contact_phone}</span>
                  <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${shelter.latitude},${shelter.longitude}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-orange-400 font-bold hover:underline block mt-1.5 flex items-center gap-1"
                  >
                    <Navigation className="h-3 w-3" />
                    <span>Get Directions</span>
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* 4. Emergency Facilities (Hospitals/Police/Relief) */}
        {facilities.map((fac) => (
          <Marker
            key={fac.id}
            position={[fac.latitude, fac.longitude]}
            icon={fac.type === 'HOSPITAL' ? icons.hospital : fac.type === 'POLICE' ? icons.police : icons.relief}
          >
            <Popup>
              <div className="p-1 text-xs">
                <strong className={fac.type === 'HOSPITAL' ? 'text-red-400' : fac.type === 'POLICE' ? 'text-blue-400' : 'text-purple-400'}>
                  {fac.type === 'RELIEF' ? 'RELIEF CENTER' : fac.type}
                </strong>
                <h4 className="font-bold text-slate-100 mt-0.5">{fac.name}</h4>
                <span className="text-[10px] text-slate-400 block mt-1">📞 {fac.contact_phone}</span>
                <a 
                  href={`https://www.google.com/maps/dir/?api=1&destination=${fac.latitude},${fac.longitude}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-orange-400 font-bold hover:underline block mt-1.5 flex items-center gap-1"
                >
                  <Navigation className="h-3 w-3" />
                  <span>Get Directions</span>
                </a>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* 5. Active SOS Requests */}
        {sosRequests.map((sos) => (
          <Marker key={sos.id} position={[sos.latitude, sos.longitude]} icon={icons.sos}>
            <Popup>
              <div className="p-2 max-w-[200px]">
                <h3 className="font-black text-sm text-red-500 mb-1">🆘 ACTIVE SOS ALERT</h3>
                {sos.citizen_name && <p className="text-xs font-bold text-slate-200">{sos.citizen_name}</p>}
                <p className="text-xs text-slate-300 italic mt-1 font-medium bg-slate-950/40 p-2 rounded border border-red-500/20">
                  "{sos.description}"
                </p>
                <div className="mt-2 text-[10px] text-slate-500 flex flex-col gap-0.5">
                  <span>Status: <strong className="text-amber-400 uppercase">{sos.status}</strong></span>
                  {sos.citizen_phone && <span>Phone: {sos.citizen_phone}</span>}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {onMapDoubleClick && (
        <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur border border-slate-700 px-3 py-1.5 rounded-lg shadow-lg z-50 text-[10px] font-bold text-orange-400 flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-orange-400 animate-ping" />
          <span>Double-click map to place SOS coords</span>
        </div>
      )}
    </div>
  );
};

export default DisasterMap;
