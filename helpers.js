// src/utils/helpers.js

export function batteryColor(v) {
  if (v > 50) return '#39ff7e';
  if (v > 20) return '#ffb700';
  return '#ff3b5c';
}

export function formatDist(m) {
  if (!m) return '0 m';

  return m >= 1000
    ? `${(m / 1000).toFixed(2)} km`
    : `${Math.round(m)} m`;
}

export function decisionColor(decision) {
  const map = {
    direct_flight: '#00f0ff',
    optimized_path: '#39ff7e',
    waypoint_routing: '#ffb700',
    emergency_return: '#ff3b5c',
  };

  return map[decision] || '#4a7080';
}

export function decisionLabel(decision) {
  return (decision || '')
    .replace(/_/g, ' ')
    .toUpperCase();
}

export function statusClass(status) {
  const map = {
    Idle: 'idle',
    Flying: 'flying',
    Airborne: 'airborne',
    Delivering: 'delivering',
    Emergency: 'emergency',
  };

  return map[status] || 'idle';
}

export function gradeColor(grade) {
  const map = {
    A: '#39ff7e',
    B: '#00f0ff',
    C: '#ffb700',
    D: '#ff3b5c',
  };

  return map[grade] || '#4a7080';
}

export function formatTime(timestamp) {
  if (!timestamp) return '—';

  return timestamp.split(' ')[1] || timestamp;
}