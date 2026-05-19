// hooks/useSocket.js
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

let socketInstance = null;

function getSocket() {
  if (!socketInstance) {
    socketInstance = io('http://localhost:5000', { transports: ['websocket', 'polling'] });
  }
  return socketInstance;
}

export function useSocket() {
  const [droneState, setDroneState] = useState({});
  const [lastMission, setLastMission] = useState(null);
  const [mlUpdate, setMlUpdate] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('drone:state', (data) => setDroneState(data));
    socket.on('drone:update', (data) => {
      setDroneState(prev => ({ ...prev, [data.id]: data }));
    });
    socket.on('mission:completed', (data) => setLastMission(data));
    socket.on('ml:analysis', (data) => setMlUpdate(data));

    return () => {
      socket.off('drone:state');
      socket.off('drone:update');
      socket.off('mission:completed');
      socket.off('ml:analysis');
    };
  }, []);

  return { droneState, lastMission, mlUpdate, connected };
}