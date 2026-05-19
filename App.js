import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, MapPin, BarChart3, ScrollText, BrainCircuit, Helicopter } from 'lucide-react';
import Dashboard from './components/Dashboard/Dashboard';
import Mission from './components/Mission/Mission';
import Analytics from './components/Analytics/Analytics';
import Logs from './components/Logs/Logs';
import AIInsights from './components/Analytics/AIInsights';
import Toast from './components/shared/Toast';
import { useToast } from './hooks/useToast';
import { useSocket } from './hooks/useSocket';
import { API } from './utils/api';

export const ToastContext = createContext(null);
export const SocketContext = createContext(null);

function Sidebar() {
  const { droneState, connected } = useContext(SocketContext);
  const droneIds = Object.keys(droneState);

  const navItems = [
    { to: '/', icon: <LayoutDashboard size={16} />, label: 'Dashboard' },
    { to: '/mission', icon: <MapPin size={16} />, label: 'Mission Control' },
    { to: '/analytics', icon: <BarChart3 size={16} />, label: 'Analytics' },
    { to: '/ai', icon: <BrainCircuit size={16} />, label: 'AI Insights' },
    { to: '/logs', icon: <ScrollText size={16} />, label: 'Mission Logs' },
  ];

  const statusClass = (s) => {
    if (!s) return 'idle';
    return s.toLowerCase().replace(' ', '');
  };

  return (
    <nav className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <div className="logo-symbol">🚁</div>
          <div>
            <div className="logo-text">DRONE AI</div>
            <div className="logo-sub">COMMAND CENTER v2.0</div>
          </div>
        </div>
      </div>

      <div className="sidebar-nav">
        <div className="nav-label">Navigation</div>
        {navItems.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            {icon}
            <span>{label}</span>
          </NavLink>
        ))}

        <div className="nav-label" style={{ marginTop: 12 }}>Fleet</div>
        {droneIds.length > 0 ? droneIds.map((id, idx) => (
          <div key={id} className="nav-item">
            <Helicopter size={14} />
            <span>{id}</span>
            <span
              className={`status-pill ${statusClass(droneState[id]?.status)}`}
              style={{ marginLeft: 'auto', fontSize: 8 }}
            >
              {(droneState[id]?.status || 'IDLE').toUpperCase()}
            </span>
          </div>
        )) : (
          ['DRONE-1', 'DRONE-2', 'DRONE-3'].map(id => (
            <div key={id} className="nav-item">
              <Helicopter size={14} />
              <span>{id}</span>
              <span className="status-pill idle" style={{ marginLeft: 'auto', fontSize: 8 }}>IDLE</span>
            </div>
          ))
        )}
      </div>

      <div className="sidebar-footer">
        <div className="sys-status">
          <div className="pulse-dot" style={{ background: connected ? '#39ff7e' : '#ff3b5c' }}></div>
          <span style={{ color: connected ? '#39ff7e' : '#ff3b5c' }}>
            {connected ? 'LIVE TELEMETRY' : 'CONNECTING...'}
          </span>
        </div>
        <div className="sys-status" style={{ fontSize: 10, color: '#2a4050', marginTop: 4 }}>
          <span>📍 Pune, Maharashtra</span>
        </div>
      </div>
    </nav>
  );
}

function TopBar() {
  const [weather, setWeather] = useState(null);
  const [time, setTime] = useState('');
  const location = useLocation();

  const titles = {
    '/': 'DASHBOARD — FLEET OVERVIEW',
    '/mission': 'MISSION CONTROL',
    '/analytics': 'ANALYTICS — PERFORMANCE METRICS',
    '/ai': 'AI INSIGHTS — LLM + RAG ENGINE',
    '/logs': 'MISSION LOGS — HISTORY',
  };

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-US', { hour12: false }));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    API.weather().then(setWeather).catch(() => {});
    const iv = setInterval(() => API.weather().then(setWeather).catch(() => {}), 30000);
    return () => clearInterval(iv);
  }, []);

  const weatherIcons = { Clear: '☀️', Windy: '💨', Cloudy: '☁️', 'Light Rain': '🌧️', Foggy: '🌫️' };

  return (
    <div className="topbar">
      <div className="topbar-title">{titles[location.pathname] || 'DRONE AI'}</div>
      <div className="topbar-right">
        {weather && (
          <div className="weather-badge">
            <span>{weatherIcons[weather.weather] || '🌡️'}</span>
            <span>{weather.weather} · {weather.wind_speed} km/h · {weather.temperature}°C</span>
          </div>
        )}
        <div className="topbar-clock">{time}</div>
      </div>
    </div>
  );
}

export default function App() {
  const { toasts, toast } = useToast();
  const socket = useSocket();

  return (
    <ToastContext.Provider value={toast}>
      <SocketContext.Provider value={socket}>
        <BrowserRouter>
          <div className="grid-bg" />
          <div className="app-shell">
            <Sidebar />
            <div className="main-content">
              <TopBar />
              <div className="page-content">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/mission" element={<Mission />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/ai" element={<AIInsights />} />
                  <Route path="/logs" element={<Logs />} />
                </Routes>
              </div>
            </div>
          </div>
          <div className="toast-container">
            {toasts.map(t => <Toast key={t.id} {...t} />)}
          </div>
        </BrowserRouter>
      </SocketContext.Provider>
    </ToastContext.Provider>
  );
}