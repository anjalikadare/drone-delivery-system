// components/Analytics/AIInsights.js
import React, { useEffect, useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { API } from '../../utils/api';
import { Send, BrainCircuit, Database, Zap, RefreshCw } from 'lucide-react';

const PRESET_QUESTIONS = [
  'What is the current fleet efficiency and which drone performs best?',
  'Are there battery anomalies or risks I should know about?',
  'What weather conditions caused the most route changes?',
  'Give me maintenance recommendations based on recent missions.',
  'Predict battery requirements for a 5km mission.',
  'Which drone has the highest obstacle encounter rate?',
];

function AnomalyCard({ anomaly }) {
  const score = anomaly.anomaly_score || 0;
  const level = score > 3 ? 'high' : score > 2 ? 'medium' : 'low';
  return (
    <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, padding: '10px 14px', marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cyan)' }}>Mission #{anomaly.mission_id} — {anomaly.drone_id}</span>
        <span className={`anomaly-badge ${level}`}>Z={score.toFixed(2)}</span>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>
        Dist: {Math.round(anomaly.distance)}m · Battery: {anomaly.battery_end}% · {anomaly.anomaly_reason || 'anomalous pattern'}
      </div>
    </div>
  );
}

export default function AIInsights() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: '🤖 **DRONE AI Intelligence Engine** — RAG + LLM powered analysis\n\nI have access to your full mission database and ML analysis. Ask me anything about fleet performance, anomalies, weather patterns, or get mission planning advice.\n\n*Configure `ANTHROPIC_API_KEY` in `server/.env` for full generative responses.*' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [anomalies, setAnomalies] = useState(null);
  const [loadingAnomalies, setLoadingAnomalies] = useState(false);
  const chatRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  const sendQuery = async (query) => {
    if (!query.trim()) return;
    const q = query.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const r = await API.aiQuery(q);
      setMessages(prev => [...prev, {
        role: 'ai',
        text: r.response,
        meta: r.cached ? '⚡ cached' : `🔄 ${r.source}`
      }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', text: '❌ AI service unavailable. Make sure the server is running.', type: 'error' }]);
    } finally { setLoading(false); }
  };

  const loadAnomalies = async () => {
    setLoadingAnomalies(true);
    try {
      const r = await API.anomalies();
      setAnomalies(r);
    } catch (e) { setAnomalies({ anomalies: [], error: 'Failed to load' }); }
    setLoadingAnomalies(false);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20, height: 'calc(100vh - 130px)' }}>
      {/* CHAT PANEL */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* RAG STATUS */}
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1, background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrainCircuit size={16} style={{ color: 'var(--purple)' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--purple)', letterSpacing: 1 }}>RAG ENGINE</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>Mission DB → Context Retrieval → LLM</div>
            </div>
          </div>
          <div style={{ flex: 1, background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Database size={16} style={{ color: 'var(--cyan)' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--cyan)', letterSpacing: 1 }}>KNOWLEDGE BASE</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>SQLite missions + ML analysis</div>
            </div>
          </div>
          <div style={{ flex: 1, background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Zap size={16} style={{ color: 'var(--amber)' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--amber)', letterSpacing: 1 }}>AGENTIC AI</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>Claude claude-sonnet-4-20250514 + Response caching</div>
            </div>
          </div>
        </div>

        {/* CHAT */}
        <div className="card" style={{ flex: 1, padding: 0, display: 'flex', flexDirection: 'column' }}>
          <div className="card-corner tl" /><div className="card-corner br" />
          <div className="chat-container" style={{ height: '100%' }}>
            <div className="chat-messages" ref={chatRef} style={{ flex: 1 }}>
              {messages.map((m, i) => (
                <div key={i} className={`chat-msg ${m.role}`}>
                  <div className="msg-label">{m.role === 'user' ? '👤 YOU' : '🤖 DRONE AI'} {m.meta && <span style={{ color: 'var(--text-muted)', fontSize: 9 }}>{m.meta}</span>}</div>
                  <div className="msg-bubble">
                    {m.role === 'ai'
                      ? <div className="insight-text"><ReactMarkdown>{m.text}</ReactMarkdown></div>
                      : m.text
                    }
                  </div>
                </div>
              ))}
              {loading && (
                <div className="chat-msg ai">
                  <div className="msg-label">🤖 DRONE AI</div>
                  <div className="msg-bubble" style={{ color: 'var(--text-dim)' }}>
                    <span style={{ animation: 'blink 1s step-end infinite' }}>Analyzing mission data...</span>
                  </div>
                </div>
              )}
            </div>
            <div className="chat-input-row">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendQuery(input)}
                placeholder="Ask about fleet performance, battery, anomalies..."
                style={{ flex: 1 }}
              />
              <button className="btn btn-purple" onClick={() => sendQuery(input)} disabled={loading || !input.trim()}>
                <Send size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* PRESET QUESTIONS */}
        <div className="card" style={{ padding: '12px 16px' }}>
          <div className="card-title">⚡ Quick Queries</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {PRESET_QUESTIONS.map((q, i) => (
              <button key={i} className="btn btn-sm btn-cyan" onClick={() => sendQuery(q)} disabled={loading}>
                {q.length > 40 ? q.slice(0, 40) + '...' : q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT: ANOMALY PANEL */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
        <div className="card" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="card-corner tr" />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>🔍 Anomaly Detection (Z-Score)</div>
            <button className="btn btn-sm btn-amber" onClick={loadAnomalies} disabled={loadingAnomalies}>
              <RefreshCw size={11} /> {loadingAnomalies ? 'Running...' : 'Run ML'}
            </button>
          </div>

          {!anomalies && (
            <div style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', fontSize: 11, textAlign: 'center', paddingTop: 40 }}>
              Click "Run ML" to detect anomalies in mission data using Z-score analysis
            </div>
          )}
          {anomalies && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
                <div style={{ background: 'var(--bg3)', borderRadius: 6, padding: '8px 12px', textAlign: 'center' }}>
                  <div className="stat-label">Anomalies Found</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--red)' }}>{anomalies.anomalies?.length || 0}</div>
                </div>
                <div style={{ background: 'var(--bg3)', borderRadius: 6, padding: '8px 12px', textAlign: 'center' }}>
                  <div className="stat-label">Anomaly Rate</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--amber)' }}>{anomalies.anomaly_rate || 0}%</div>
                </div>
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {anomalies.anomalies?.length === 0 && (
                  <div style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)', fontSize: 11, textAlign: 'center', padding: 20 }}>
                    ✅ No anomalies detected — fleet operating normally
                  </div>
                )}
                {(anomalies.anomalies || []).map((a, i) => <AnomalyCard key={i} anomaly={a} />)}
              </div>
            </>
          )}
        </div>

        {/* ML ALGORITHMS CARD */}
        <div className="card">
          <div className="card-title">🔬 Active ML Models</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { name: 'Z-Score Anomaly Detection', status: 'active', color: 'var(--red)' },
              { name: 'Linear Regression (Battery)', status: 'active', color: 'var(--cyan)' },
              { name: 'Pearson Correlation Analysis', status: 'active', color: 'var(--green)' },
              { name: 'Route Efficiency Scoring', status: 'active', color: 'var(--amber)' },
              { name: 'RAG + LLM (Claude)', status: 'ready', color: 'var(--purple)' },
              { name: 'Time-Series Trend Analysis', status: 'active', color: 'var(--cyan)' },
            ].map(m => (
              <div key={m.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>{m.name}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: m.color }}>● {m.status.toUpperCase()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}