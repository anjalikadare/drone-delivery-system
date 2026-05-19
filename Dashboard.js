// components/Dashboard/Dashboard.js
import React, { useEffect, useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, Route, Battery, Helicopter, RefreshCw, AlertTriangle, BarChart3 } from 'lucide-react';
import { API } from '../../utils/api';
import { ToastContext, SocketContext } from '../../App';
import { batteryColor, formatDist, decisionLabel, decisionColor } from '../../utils/helpers';

function StatCard({ label, value, sub, accent, icon: Icon, unit }) {
  return (
    <div className="stat-card" style={{ '--accent': accent }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">
        {value}<span>{unit}</span>
      </div>
      <div className="stat-sub">{sub}</div>
      {Icon && <Icon className="stat-icon" size={32} style={{ color: accent, opacity: 0.15, position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)' }} />}
    </div>
  );
}

function DroneCard({ id, drone }) {
  const bc = batteryColor(drone.battery);
  const sc = (drone.status || 'idle').toLowerCase();
  return (
    <div className="drone-card">
      <div className="drone-header">
        <div className="drone-id">{id}</div>
        <span className={`status-pill ${sc}`}>{(drone.status || 'IDLE').toUpperCase()}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-dim)', marginBottom: 6 }}>
        <span style={{ color: bc }}>⚡ {drone.battery}%</span>
        <span style={{ color: 'var(--cyan)' }}>🚀 {drone.mission_count} missions</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${drone.battery}%`, background: bc }} />
      </div>
      <div className="drone-stats">
        <span>Lat: {(drone.lat || 0).toFixed(4)}</span>
        <span>Lon: {(drone.lon || 0).toFixed(4)}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const toast = useContext(ToastContext);
  const { droneState, lastMission } = useContext(SocketContext);
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const consoleRef = useRef(null);
  const navigate = useNavigate();

  const addLog = (msg, type = 'info') => {
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false });
    setLogs(prev => [...prev.slice(-30), { msg, type, ts }]);
  };

  useEffect(() => {
    if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [logs]);

  useEffect(() => {
    API.analytics().then(a => {
      setAnalytics(a);
      addLog('Analytics loaded', 'info');
    }).catch(() => addLog('Analytics unavailable', 'error'));
    addLog('Dashboard initialized', 'info');
    addLog('Monitoring 3 drones via WebSocket', 'info');
  }, []);

  useEffect(() => {
    if (lastMission) {
      addLog(`Mission #${lastMission.id}: ${lastMission.drone_id} → ${formatDist(lastMission.distance)} [${decisionLabel(lastMission.decision)}]`, 'success');
      API.analytics().then(setAnalytics).catch(() => {});
    }
  }, [lastMission]);

  const drones = Object.keys(droneState).length > 0 ? droneState : {};
  const avgBattery = Object.values(drones).length
    ? Math.round(Object.values(drones).reduce((s, d) => s + d.battery, 0) / Object.values(drones).length)
    : 0;

  const emergencyAll = async () => {
    try {
      for (const id of Object.keys(drones)) await API.emergency(id);
      toast('🚨 Emergency return activated for all drones!', 'error', 5000);
      addLog('EMERGENCY: All drones returning home', 'error');
    } catch (e) {
      toast('Emergency command failed', 'error');
    }
  };

  return (
    <>
      <div className="stat-grid mb-6">
        <StatCard label="Total Missions" value={analytics?.total_missions || 0} sub="All time" accent="#00f0ff" icon={Rocket} unit="" />
        <StatCard label="Avg Distance" value={analytics ? Math.round(analytics.avg_distance) : '—'} unit=" m" sub="Per mission" accent="#39ff7e" icon={Route} />
        <StatCard label="Fleet Avg Battery" value={avgBattery || (analytics ? Math.round(analytics.avg_battery_remaining) : '—')} unit="%" sub="Across drones" accent="#ffb700" icon={Battery} />
        <StatCard label="Active Drones" value={Object.keys(drones).length || 3} sub="Online" accent="#9b5cff" icon={Helicopter} unit="" />
      </div>

      <div className="section-header mb-4">
        <div className="section-title">Fleet Status</div>
        <button className="btn btn-sm btn-cyan" onClick={() => API.drones().catch(() => {})}>
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      <div className="drone-fleet mb-6">
        {Object.entries(drones).length > 0
          ? Object.entries(drones).map(([id, d]) => <DroneCard key={id} id={id} drone={d} />)
          : ['DRONE-1', 'DRONE-2', 'DRONE-3'].map(id => (
              <div key={id} className="drone-card">
                <div className="drone-header">
                  <div className="drone-id">{id}</div>
                  <span className="status-pill idle">IDLE</span>
                </div>
                <div style={{ color: 'var(--text-dim)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>Connecting to server...</div>
              </div>
            ))
        }
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-corner tl" /><div className="card-corner br" />
          <div className="card-title"><Rocket size={12} /> Quick Actions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn btn-cyan btn-lg full-w" onClick={() => navigate('/mission')}>
              <MapPin size={14} /> Open Mission Control
            </button>
            <button className="btn btn-amber btn-lg full-w" onClick={emergencyAll}>
              <AlertTriangle size={14} /> Emergency — All Drones Return
            </button>
            <button className="btn btn-green btn-lg full-w" onClick={() => navigate('/analytics')}>
              <BarChart3 size={14} /> View Analytics & ML Insights
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-corner tr" /><div className="card-corner bl" />
          <div className="card-title">🖥️ Live Console</div>
          <div className="console-box" ref={consoleRef} style={{ height: 180 }}>
            {logs.map((l, i) => (
              <div key={i} className={`console-line ${l.type}`}>[{l.ts}] {l.msg}</div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function MapPin({ size }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
}