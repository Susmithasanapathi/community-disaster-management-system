import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [incomingAlert, setIncomingAlert] = useState(null);
  const [incomingSos, setIncomingSos] = useState(null);
  const [sosStatusUpdate, setSosStatusUpdate] = useState(null);
  const [activeNotifications, setActiveNotifications] = useState([]);

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.close();
        setSocket(null);
      }
      return;
    }

    const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';
    const wsUrl = `${WS_BASE_URL}/api/ws/${user.id}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('WebSocket Gateway Connected.');
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        console.log('WS Message Received:', payload);
        
        const timestamp = new Date().toLocaleTimeString();
        
        if (payload.type === 'DISASTER_ALERT') {
          setIncomingAlert(payload.data);
          setActiveNotifications(prev => [
            {
              id: Math.random().toString(),
              type: 'ALERT',
              title: `🚨 EMERGENCY ALERT: ${payload.data.title}`,
              message: payload.data.description,
              time: timestamp
            },
            ...prev
          ]);
        } else if (payload.type === 'NEW_SOS') {
          setIncomingSos(payload.data);
          setActiveNotifications(prev => [
            {
              id: Math.random().toString(),
              type: 'SOS',
              title: `🆘 SOS REQUEST: Nearby Emergency`,
              message: `${payload.data.citizen_name} requested help: "${payload.data.description}"`,
              time: timestamp
            },
            ...prev
          ]);
        } else if (payload.type === 'SOS_ACCEPTED') {
          setSosStatusUpdate(payload.data);
          setActiveNotifications(prev => [
            {
              id: Math.random().toString(),
              type: 'SUCCESS',
              title: `✅ RESCUE ASSIGNED`,
              message: `Volunteer ${payload.data.volunteer_name} (${payload.data.volunteer_phone}) is on their way to rescue you!`,
              time: timestamp
            },
            ...prev
          ]);
        }
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket Error:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket Gateway Closed.');
    };

    setSocket(ws);

    return () => {
      ws.close();
    };
  }, [user]);

  const clearNotification = (id) => {
    setActiveNotifications(prev => prev.filter(n => n.id !== id));
  };

  const addManualNotification = (title, message, type = 'INFO') => {
    setActiveNotifications(prev => [
      {
        id: Math.random().toString(),
        type,
        title,
        message,
        time: new Date().toLocaleTimeString()
      },
      ...prev
    ]);
  };

  const value = {
    socket,
    incomingAlert,
    incomingSos,
    sosStatusUpdate,
    notifications: activeNotifications,
    clearNotification,
    addManualNotification
  };

  return <SocketContext.Provider value={value}>{SocketContext && children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
