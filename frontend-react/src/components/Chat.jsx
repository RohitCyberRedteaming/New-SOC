import React, { useState, useRef, useEffect } from 'react';
import { chatAPI } from '../api';

const SUGGESTIONS = [
  "What are the most critical alerts right now?",
  "Analyze the latest ransomware indicator",
  "Show me MITRE ATT&CK techniques detected today",
  "What UEBA anomalies should I investigate?",
  "Are there any dark web credentials found?",
  "Generate an incident response plan for lateral movement",
  "What is our current compliance posture?",
  "Hunt for PowerShell living-off-the-land activity",
];

export default function Chat({ user }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `👁️ **Third-EYE AI SOC Analyst Online**\n\nI'm your AI-powered Security Operations Center analyst. I can help you with:\n\n• 🚨 Alert investigation and triage\n• 🕵️ Threat hunting and intelligence analysis\n• 📋 MITRE ATT&CK technique mapping\n• 👤 UEBA behavioral anomaly analysis\n• 🌑 Dark web monitoring insights\n• ✅ Compliance framework assessment\n• 🔧 Incident response guidance\n• 🤖 SOAR playbook recommendations\n\nConfigure **OPENAI_API_KEY** in .env for full GPT-4 capabilities. How can I assist your SOC operations today?`,
      time: new Date().toLocaleTimeString(),
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(`session_${user?.id}_${Date.now()}`);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');

    setMessages(prev => [...prev, { role: 'user', content: msg, time: new Date().toLocaleTimeString() }]);
    setLoading(true);

    try {
      const res = await chatAPI.send(msg, sessionId, {});
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: res.data.response,
        time: new Date().toLocaleTimeString(),
        model: res.data.model,
        tokens: res.data.tokens_used,
      }]);
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Connection error. Please check the backend is running.',
        time: new Date().toLocaleTimeString(),
      }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🤖 AI SOC Analyst</div>
        <button className="btn btn-ghost btn-sm" onClick={() => setMessages([])}>Clear Chat</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 20, height: 'calc(100vh - 160px)' }}>
        {/* Chat area */}
        <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {messages.map((m, i) => (
              <div key={i} className={`message ${m.role}`}>
                <div className="message-avatar">
                  {m.role === 'user' ? '👤' : '👁️'}
                </div>
                <div>
                  <div className="message-content">{m.content}</div>
                  <div className="message-time">
                    {m.time}
                    {m.model && <span style={{ marginLeft: 8, color: 'var(--accent-cyan)' }}>• {m.model}</span>}
                    {m.tokens > 0 && <span style={{ marginLeft: 8 }}>• {m.tokens} tokens</span>}
                  </div>
                </div>
              </div>
            ))}
            {loading && (
              <div className="message assistant">
                <div className="message-avatar">👁️</div>
                <div className="message-content">
                  <span className="spinner" style={{ width: 16, height: 16 }} />
                  <span style={{ marginLeft: 8, color: 'var(--text-muted)' }}>Analyzing...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ padding: 16, borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
            <textarea
              ref={inputRef}
              className="input"
              placeholder="Ask your SOC analyst anything... (Shift+Enter for newline)"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              style={{ resize: 'none', height: 56, lineHeight: 1.5 }}
            />
            <button className="btn btn-cyan" style={{ height: 56, width: 56, justifyContent: 'center', flexShrink: 0 }} onClick={() => send()} disabled={loading || !input.trim()}>
              {loading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : '↑'}
            </button>
          </div>
        </div>

        {/* Suggestions panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card" style={{ flex: 1 }}>
            <div className="card-title">💡 Quick Actions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} className="btn btn-ghost btn-sm" style={{ textAlign: 'left', justifyContent: 'flex-start', whiteSpace: 'normal', lineHeight: 1.4, height: 'auto', padding: '8px 12px' }} onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title">📡 Session</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              <div>Messages: {messages.length}</div>
              <div style={{ marginTop: 4 }}>Session: {sessionId.slice(-8)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
