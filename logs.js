import React, { useEffect, useState } from 'react';
import { API } from '../../utils/api';

export default function Logs() {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.missions()
      .then((data) => {
        setMissions(data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div
        style={{
          textAlign: 'center',
          paddingTop: 80,
          color: 'var(--text-dim)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        Loading mission logs...
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-corner tl" />
      <div className="card-corner br" />

      <div className="card-title">
        📜 Mission Logs
      </div>

      <div
        style={{
          maxHeight: '70vh',
          overflowY: 'auto',
        }}
      >
        <table className="logs-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Drone</th>
              <th>Distance</th>
              <th>Battery</th>
              <th>Decision</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {missions.length > 0 ? (
              missions.map((m, i) => (
                <tr key={i}>
                  <td>{m.id}</td>

                  <td
                    style={{
                      color: 'var(--cyan)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {m.drone_id}
                  </td>

                  <td>{Math.round(m.distance || 0)} m</td>

                  <td
                    style={{
                      color:
                        m.battery_end > 50
                          ? '#39ff7e'
                          : m.battery_end > 20
                          ? '#ffb700'
                          : '#ff3b5c',
                    }}
                  >
                    {m.battery_end}%
                  </td>

                  <td>
                    {(m.decision || 'unknown')
                      .replace(/_/g, ' ')
                      .toUpperCase()}
                  </td>

                  <td>
                    <span className="badge badge-green">
                      COMPLETED
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6">
                  <div
                    style={{
                      padding: 20,
                      textAlign: 'center',
                      color: 'var(--text-dim)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    No mission logs found
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}