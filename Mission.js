// components/Mission/Mission.js
import React, { useEffect, useState, useRef, useContext } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API } from '../../utils/api';
import { ToastContext, SocketContext } from '../../App';
import { batteryColor, formatDist, decisionLabel, decisionColor } from '../../utils/helpers';
import { PlaneTakeoff, Navigation, Package, Home, AlertTriangle, BrainCircuit } from 'lucide-react';

const HOME = [18.5204, 73.8567];

function makeIcon(emoji, color, label) {
  return L.divIcon({
    className: '',
    html: `<div style="width:38px;height:38px;background:rgba(3,11,20,.9);border:2px solid ${color};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 0 18px ${color}60;position:relative;animation:droneFloat 2s ease-in-out infinite">${emoji}<div style="position:absolute;bottom:-6px;right:-4px;background:rgba(3,11,20,.95);border:1px solid ${color};border-radius:4px;font-size:8px;padding:1px 4px;color:${color};font-family:monospace;font-weight:bold">${label}</div></div>`,
    iconSize: [38, 38], iconAnchor: [19, 19],
  });
}

function makeTargetIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:28px;height:28px;border:2px solid #ff3b5c;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 0 18px #ff3b5c80;background:rgba(255,59,92,0.15);animation:pulse 1.5s ease-in-out infinite">📦</div>`,
    iconSize: [28, 28], iconAnchor: [14, 14],
  });
}

function makeHomeIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:30px;height:30px;background:rgba(3,11,20,.9);border:2px solid #9b5cff;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 0 15px #9b5cff60">🏠</div>`,
    iconSize: [30, 30], iconAnchor: [15, 15],
  });
}

function droneColor(status) {
  const m = { Idle: '#4a7080', Flying: '#00f0ff', Delivering: '#39ff7e', Emergency: '#ff3b5c', Airborne: '#00f0ff' };
  return m[status] || '#4a7080';
}

function ClickHandler({ onMapClick }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function Mission() {
  const toast = useContext(ToastContext);
  const { droneState } = useContext(SocketContext);
  const [selectedDrone, setSelectedDrone] = useState('DRONE-1');
  const [target, setTarget] = useState(null);
  const [missionData, setMissionData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deliveryPct, setDeliveryPct] = useState(0);
  const [path, setPath] = useState(null);
  const [logs, setLogs] = useState([]);
  const [localDrones, setLocalDrones] = useState({});
  const [aiPlan, setAiPlan] = useState(null);
  const consoleRef = useRef(null);

  const addLog = (msg, type = 'info') => {
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false });
    setLogs(prev => [...prev.slice(-40), { msg, type, ts }]);
  };

  useEffect(() => {
    API.drones().then(setLocalDrones).catch(() => {});
    addLog('Mission Control initialized', 'info');
    addLog('Click map to select delivery target', 'info');
  }, []);

  useEffect(() => {
    if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [logs]);

  const drones = Object.keys(droneState).length > 0 ? droneState : localDrones;
  const currentDrone = drones[selectedDrone] || {};

  const handleMapClick = (lat, lon) => {
    setTarget({ lat, lon });
    addLog(`Target set: ${lat.toFixed(5)}, ${lon.toFixed(5)}`, 'info');
  };

  const doTakeoff = async () => {
    try {
      await API.takeoff(selectedDrone);
      toast(`${selectedDrone} airborne!`, 'success');
      addLog(`Takeoff: ${selectedDrone}`, 'info');
      API.drones().then(setLocalDrones).catch(() => {});
    } catch (e) { toast('Takeoff failed', 'error'); }
  };

  const doGoto = async () => {
    if (!target) { toast('Select a target on the map first', 'warning'); return; }
    setLoading(true);
    try {
      const r = await API.goto(selectedDrone, target.lat, target.lon);
      setMissionData(r);
      setPath([[currentDrone.lat || HOME[0], currentDrone.lon || HOME[1]], [target.lat, target.lon]]);
      addLog(`AI: ${decisionLabel(r.ai_decision)} | Dist: ${formatDist(r.distance)} | Obstacle: ${r.obstacle}`, 'info');
      if (r.obstacle !== 'None') toast(`⚠ Obstacle: ${r.obstacle}`, 'warning', 4000);
      if (r.battery < 20) toast(`🔋 ${selectedDrone} battery critical!`, 'error', 5000);
      toast(`Mission dispatched — ETA ${r.eta}s`, 'success');
      API.drones().then(setLocalDrones).catch(() => {});
    } catch (e) {
      toast('Mission failed — check backend', 'error');
      addLog('ERROR: Mission failed', 'error');
    } finally { setLoading(false); }
  };

  const doDeliver = async () => {
    try {
      await API.deliver(selectedDrone);
      toast('📦 Package delivered!', 'success');
      addLog('Delivery complete', 'success');
      let pct = 0;
      const iv = setInterval(() => { pct = Math.min(pct + 2, 100); setDeliveryPct(pct); if (pct >= 100) clearInterval(iv); }, 40);
      API.drones().then(setLocalDrones).catch(() => {});
    } catch (e) { toast('Delivery failed', 'error'); }
  };

  const doReturn = async () => {
    try {
      await API.returnHome(selectedDrone);
      toast(`${selectedDrone} returning home`, 'info');
      addLog(`Return home: ${selectedDrone}`, 'info');
      setPath(null);
      API.drones().then(setLocalDrones).catch(() => {});
    } catch (e) { toast('Return failed', 'error'); }
  };

  const doEmergency = async () => {
    try {
      await API.emergency(selectedDrone);
      toast(`🚨 EMERGENCY ACTIVATED — ${selectedDrone}`, 'error', 5000);
      addLog(`EMERGENCY: ${selectedDrone} force returning`, 'error');
      API.drones().then(setLocalDrones).catch(() => {});
    } catch (e) { toast('Emergency command failed', 'error'); }
  };

  const getAIPlan = async () => {
    if (!target) { toast('Set a target first', 'warning'); return; }
    setAiPlan('Loading AI mission plan...');
    try {
      const r = await API.missionPlan(selectedDrone, target.lat, target.lon);
      setAiPlan(r.plan);
      addLog('AI mission plan generated', 'success');
    } catch (e) {
      setAiPlan('AI planning unavailable. Configure ANTHROPIC_API_KEY for full LLM support.');
    }
  };

  const bc = batteryColor(currentDrone.battery || 0);

  return (
    <div className="mission-layout" style={{ height: 'calc(100vh - 106px)', gap: 16, display: 'grid', gridTemplateColumns: '1fr 310px' }}>
      {/* MAP */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="map-container" style={{ flex: 1 }}>
          <div className="map-overlay-badge">
            ⊕ CLICK MAP TO SET TARGET &nbsp;|&nbsp;
            <span>{target ? `${target.lat.toFixed(5)}, ${target.lon.toFixed(5)}` : 'No target'}</span>
          </div>
          <MapContainer center={HOME} zoom={13} style={{ width: '100%', height: '100%' }} zoomControl={false}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
            <ClickHandler onMapClick={handleMapClick} />
            <Marker position={HOME} icon={makeHomeIcon()}>
              <Popup><b style={{ color: '#9b5cff' }}>HOME BASE</b><br />Pune, Maharashtra</Popup>
            </Marker>
            {Object.entries(drones).map(([id, d]) => (
              <Marker key={id} position={[d.lat || HOME[0], d.lon || HOME[1]]}
                icon={makeIcon('🚁', droneColor(d.status), id.replace('DRONE-', ''))}>
                <Popup>
                  <div style={{ color: '#c8e8f0', fontFamily: 'monospace', fontSize: 12 }}>
                    <b style={{ color: '#00f0ff' }}>{id}</b><br />
                    Status: {d.status}<br />
                    Battery: {d.battery}%<br />
                    Missions: {d.mission_count}
                  </div>
                </Popup>
              </Marker>
            ))}
            {target && <Marker position={[target.lat, target.lon]} icon={makeTargetIcon()}><Popup>📦 Target</Popup></Marker>}
            {path && <Polyline positions={path} color="#00f0ff" weight={2} opacity={0.7} dashArray="8 6" />}
          </MapContainer>
        </div>

        {/* BUTTON ROW */}
        <div className="card" style={{ padding: '12px 16px' }}>
          <div className="card-corner tl" /><div className="card-corner br" />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-cyan" onClick={doTakeoff}><PlaneTakeoff size={13} /> Takeoff</button>
              <button className="btn btn-green" onClick={doGoto} disabled={loading}>
                <Navigation size={13} /> {loading ? 'Routing...' : 'Go To'}
              </button>
              <button className="btn btn-amber" onClick={doDeliver}><Package size={13} /> Deliver</button>
              <button className="btn btn-cyan" onClick={doReturn}><Home size={13} /> Return Home</button>
              <button className="btn btn-purple" onClick={getAIPlan}><BrainCircuit size={13} /> AI Plan</button>
            </div>
            <button className="btn btn-red" onClick={doEmergency}><AlertTriangle size={13} /> EMERGENCY</button>
          </div>
        </div>
      </div>

      {/* SIDEBAR */}
      <div className="mission-sidebar">
        <div className="card">
          <div className="card-corner tl" />
          <div className="card-title">🚁 Active Drone</div>
          <select value={selectedDrone} onChange={e => setSelectedDrone(e.target.value)} style={{ width: '100%', marginBottom: 12 }}>
            <option value="DRONE-1">DRONE-1</option>
            <option value="DRONE-2">DRONE-2</option>
            <option value="DRONE-3">DRONE-3</option>
          </select>
          <div className="data-row"><span className="label">Status</span>
            <span className="value cyan">{currentDrone.status || '—'}</span>
          </div>
          <div className="data-row"><span className="label">Battery</span>
            <span className="value" style={{ color: bc }}>{currentDrone.battery ?? '—'}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${currentDrone.battery || 0}%`, background: bc }} />
          </div>
          <div className="data-row"><span className="label">Missions</span>
            <span className="value">{currentDrone.mission_count ?? '—'}</span>
          </div>
        </div>

        <div className="card">
          <div className="card-corner tr" />
          <div className="card-title">📡 Mission Data</div>
          {missionData ? (<>
            <div className="data-row"><span className="label">AI Decision</span>
              <span className="value" style={{ color: decisionColor(missionData.ai_decision) }}>{decisionLabel(missionData.ai_decision)}</span>
            </div>
            <div className="data-row"><span className="label">Distance</span>
              <span className="value">{formatDist(missionData.distance)}</span>
            </div>
            <div className="data-row"><span className="label">ETA</span>
              <span className="value green">{missionData.eta}s</span>
            </div>
            <div className="data-row"><span className="label">Obstacle</span>
              <span className="value" style={{ color: missionData.obstacle !== 'None' ? 'var(--red)' : 'var(--green)' }}>{missionData.obstacle}</span>
            </div>
            <div className="data-row"><span className="label">Weather</span>
              <span className="value">{missionData.weather}</span>
            </div>
            <div className="data-row"><span className="label">ML Drain Pred.</span>
              <span className="value" style={{ color: 'var(--purple)' }}>{missionData.ml_prediction?.predicted_drain ?? '—'}%</span>
            </div>
            <hr className="divider" />
            <div className="stat-label" style={{ marginBottom: 6 }}>Delivery Progress</div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${deliveryPct}%`, background: 'linear-gradient(90deg, #00f0ff, #39ff7e)' }} />
            </div>
            <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>{deliveryPct}%</div>
          </>) : (
            <div style={{ color: 'var(--text-dim)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>No mission data yet</div>
          )}
        </div>

        {aiPlan && (
          <div className="card" style={{ borderColor: 'rgba(155,92,255,0.3)' }}>
            <div className="card-title" style={{ color: 'var(--purple)' }}>🤖 AI Mission Plan</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text)', lineHeight: 1.6 }}>{aiPlan}</div>
          </div>
        )}

        <div className="card" style={{ flex: 1 }}>
          <div className="card-corner bl" />
          <div className="card-title">🖥️ Console</div>
          <div className="console-box" ref={consoleRef} style={{ height: 200 }}>
            {logs.map((l, i) => (
              <div key={i} className={`console-line ${l.type}`}>[{l.ts}] {l.msg}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}