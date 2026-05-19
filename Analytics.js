// components/Analytics/Analytics.js
import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, Tooltip, XAxis, YAxis,
  CartesianGrid, ResponsiveContainer, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import { API } from '../../utils/api';
import { batteryColor, formatDist, gradeColor } from '../../utils/helpers';

const COLORS = { cyan: '#00f0ff', green: '#39ff7e', amber: '#ffb700', red: '#ff3b5c', purple: '#9b5cff' };
const colorArr = Object.values(COLORS);

const tooltipStyle = {
  contentStyle: { background: 'rgba(3,11,20,.97)', border: '1px solid rgba(0,240,255,.3)', borderRadius: 8, fontFamily: 'Share Tech Mono, monospace', fontSize: 11 },
  labelStyle: { color: '#00f0ff' },
  itemStyle: { color: '#c8e8f0' }
};

const axisStyle = { fill: '#4a7080', fontFamily: 'Share Tech Mono, monospace', fontSize: 10 };
const gridStyle = { stroke: 'rgba(0,240,255,0.05)' };

function ChartCard({ title, children }) {
  return (
    <div className="chart-card">
      <div className="card-title">{title}</div>
      {children}
    </div>
  );
}

function StatCard({ label, value, unit, accent }) {
  return (
    <div className="stat-card" style={{ '--accent': accent }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}<span>{unit}</span></div>
    </div>
  );
}

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [mlData, setMlData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([API.analytics(), API.mlAnalysis()])
      .then(([a, ml]) => { setAnalytics(a); setMlData(ml); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: 'center', paddingTop: 80, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>Loading analytics...</div>;
  if (!analytics) return <div style={{ textAlign: 'center', paddingTop: 80, color: 'var(--red)', fontFamily: 'var(--font-mono)' }}>No data — run some missions first</div>;

  const obsData = (analytics.obstacles || []).map(o => ({ name: o.obstacle, value: o.c }));
  const decData = (analytics.decisions || []).map(d => ({ name: d.decision.replace(/_/g, ' '), value: d.c }));
  const recentDist = [...(analytics.recent_distances || [])].reverse().map((r, i) => ({ idx: i + 1, distance: r.distance, battery: r.battery_end, drone: r.drone_id }));
  const byDroneData = (analytics.missions_by_drone || []).map(d => ({ name: d.drone_id, missions: d.c }));
  const dronePerf = (mlData?.drone_performance || []).map(d => ({
    name: d.drone_id, efficiency: d.avg_efficiency, distance: d.avg_distance,
    drain: d.avg_battery_drain, grade: d.performance_grade
  }));
  const hourlyData = (analytics.hourly_activity || []).map(h => ({
    hour: `${h.hour}:00`, missions: h.c, avg_dist: Math.round(h.avg_dist || 0)
  }));

  const decColors = { 'direct flight': COLORS.cyan, 'optimized path': COLORS.green, 'waypoint routing': COLORS.amber, 'emergency return': COLORS.red };

  return (
    <>
      {/* STAT ROW */}
      <div className="stat-grid mb-6">
        <StatCard label="Total Missions" value={analytics.total_missions || 0} unit="" accent="#00f0ff" />
        <StatCard label="Avg Distance" value={Math.round(analytics.avg_distance || 0)} unit=" m" accent="#39ff7e" />
        <StatCard label="Avg Battery Left" value={Math.round(analytics.avg_battery_remaining || 0)} unit="%" accent="#ffb700" />
        <StatCard label="Anomaly Rate" value={mlData?.anomaly_detection?.anomaly_rate || 0} unit="%" accent="#ff3b5c" />
      </div>

      {/* ML INSIGHTS */}
      {mlData?.insights?.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div className="section-header mb-4">
            <div className="section-title">🤖 ML SYSTEM INSIGHTS</div>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {mlData.insights.map((ins, i) => (
              <div key={i} style={{ background: 'var(--purple-dim)', border: '1px solid rgba(155,92,255,0.2)', borderRadius: 8, padding: '8px 14px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text)', flex: 1, minWidth: 200 }}>
                {ins}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CHARTS ROW 1 */}
      <div className="analytics-grid mb-6">
        <ChartCard title="📊 Missions Per Drone">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byDroneData}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="name" tick={axisStyle} />
              <YAxis tick={axisStyle} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="missions" fill={COLORS.cyan} fillOpacity={0.6} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="🥧 AI Decision Breakdown">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={decData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={45}>
                {decData.map((entry, i) => (
                  <Cell key={i} fill={(decColors[entry.name] || colorArr[i % colorArr.length]) + '80'} stroke={decColors[entry.name] || colorArr[i % colorArr.length]} strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip {...tooltipStyle} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 10, color: '#c8e8f0' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* CHARTS ROW 2 */}
      <div className="analytics-grid mb-6">
        <ChartCard title="📈 Recent Mission Distances">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={recentDist}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="idx" tick={axisStyle} />
              <YAxis tick={axisStyle} />
              <Tooltip {...tooltipStyle} />
              <Line type="monotone" dataKey="distance" stroke={COLORS.cyan} dot={{ fill: COLORS.cyan, r: 4 }} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="🚧 Obstacle Frequency">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={obsData}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="name" tick={axisStyle} />
              <YAxis tick={axisStyle} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {obsData.map((entry, i) => (
                  <Cell key={i} fill={entry.name === 'None' ? COLORS.green + '60' : COLORS.red + '60'} stroke={entry.name === 'None' ? COLORS.green : COLORS.red} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ML CHARTS ROW */}
      <div className="analytics-grid mb-6">
        {hourlyData.length > 0 && (
          <ChartCard title="🕐 Hourly Mission Activity">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={hourlyData}>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="hour" tick={axisStyle} />
                <YAxis tick={axisStyle} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="missions" fill={COLORS.purple + '60'} stroke={COLORS.purple} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {dronePerf.length > 0 && (
          <ChartCard title="🏆 Drone Performance Comparison (ML Scored)">
            <div style={{ padding: '8px 0' }}>
              {dronePerf.map(d => (
                <div key={d.name} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cyan)' }}>{d.name}</span>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>{d.efficiency}%</span>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: gradeColor(d.grade) }}>{d.grade}</span>
                    </div>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${d.efficiency}%`, background: gradeColor(d.grade) }} />
                  </div>
                  <div style={{ display: 'flex', gap: 16, marginTop: 4, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>
                    <span>Avg dist: {formatDist(d.distance)}</span>
                    <span>Avg drain: {d.drain}%</span>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        )}
      </div>

      {/* ML METADATA */}
      {mlData?.model_metadata && (
        <div className="card">
          <div className="card-title">🔬 ML Model Metadata</div>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <div>
              <div className="stat-label">Algorithms</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                {mlData.model_metadata.algorithms.map(a => (
                  <span key={a} className="badge badge-purple">{a}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="stat-label">Data Points</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--cyan)', marginTop: 6 }}>{mlData.model_metadata.data_points}</div>
            </div>
            {mlData.feature_correlations && (
              <div>
                <div className="stat-label">Distance ↔ Battery Correlation</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--green)', marginTop: 6 }}>
                  r = {mlData.feature_correlations.distance_vs_battery_drain}
                  <span style={{ fontSize: 11, color: 'var(--text-dim)', marginLeft: 8 }}>({mlData.feature_correlations.label})</span>
                </div>
              </div>
            )}
            {mlData.trends && (
              <div>
                <div className="stat-label">Trends</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text)', marginTop: 6, lineHeight: 1.8 }}>
                  📏 Distance: <span style={{ color: 'var(--cyan)' }}>{mlData.trends.distance_trend}</span><br />
                  🔋 Battery: <span style={{ color: batteryColor(mlData.trends.battery_trend === 'depleting' ? 10 : 80) }}>{mlData.trends.battery_trend}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}