import React, { useState, useRef } from 'react';
import { voiceAPI } from '../api';

export default function Voice() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState(null);
  const [history, setHistory] = useState([]);
  const recognitionRef = useRef(null);

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Speech Recognition not supported in this browser. Use Chrome.'); return; }
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join('');
      setTranscript(t);
    };
    recognition.onend = () => { setListening(false); if (transcript) processCommand(transcript); };
    recognition.onerror = () => setListening(false);
    recognition.start();
    recognitionRef.current = recognition;
  };

  const stopListening = () => { recognitionRef.current?.stop(); setListening(false); };

  const processCommand = async (text) => {
    if (!text.trim()) return;
    try {
      const r = await voiceAPI.command(text);
      const resp = r.data;
      setResponse(resp);
      setHistory(prev => [{ transcript: text, response: resp.response, intent: resp.intent, time: new Date().toLocaleTimeString() }, ...prev.slice(0, 9)]);
      speak(resp.response);
    } catch (e) { console.error(e); }
  };

  const speak = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 1.0; utt.pitch = 1.0; utt.lang = 'en-US';
    window.speechSynthesis.speak(utt);
  };

  const manualSubmit = async () => { if (transcript.trim()) await processCommand(transcript); };

  return (
    <div>
      <div className="section-header"><div className="section-title">🎤 Voice SOC Assistant</div></div>

      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: 40, marginBottom: 24 }}>
          <div className={`voice-orb ${listening ? 'listening' : ''}`} onClick={listening ? stopListening : startListening}>
            <span style={{ fontSize: 40 }}>{listening ? '🔴' : '🎤'}</span>
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>{listening ? 'Listening...' : 'Click to speak'}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{listening ? 'Speak your SOC command' : 'Voice commands for SOC operations'}</p>

          {transcript && (
            <div style={{ marginTop: 20, background: 'var(--bg-secondary)', borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Transcript</div>
              <div style={{ fontSize: 15, color: 'var(--text-primary)' }}>{transcript}</div>
              {!listening && <button className="btn btn-cyan" style={{ marginTop: 12 }} onClick={manualSubmit}>Process Command →</button>}
            </div>
          )}

          {response && (
            <div style={{ marginTop: 20, background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 10, padding: 16, textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: 'var(--accent-cyan)', fontWeight: 600 }}>👁️ Third-EYE Response</span>
                <span className="badge badge-info">{response.intent}</span>
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{response.response}</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">💡 Voice Commands</div>
          <div className="grid-2">
            {[
              ['📊 "Current status"', 'Get SOC overview'],
              ['🚨 "Show critical alerts"', 'List critical alerts'],
              ['📋 "Give me a summary"', '24h security summary'],
              ['🕵️ "Start threat hunt"', 'Begin threat hunting'],
              ['🌑 "Dark web status"', 'Check dark web findings'],
              ['✅ "Compliance status"', 'Framework compliance'],
            ].map(([cmd, desc]) => (
              <div key={cmd} style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 8, cursor: 'pointer' }} onClick={() => { setTranscript(cmd.replace(/['"🚨📊📋🕵️🌑✅]/g, '').trim()); processCommand(cmd.replace(/['"🚨📊📋🕵️🌑✅]/g, '').trim()); }}>
                <div style={{ fontWeight: 500, fontSize: 13 }}>{cmd}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>

        {history.length > 0 && (
          <div className="card" style={{ marginTop: 20 }}>
            <div className="card-title">📜 Command History</div>
            {history.map((h, i) => (
              <div key={i} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--text-secondary)' }}>"{h.transcript}"</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{h.time}</span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.5 }}>{h.response?.slice(0, 120)}...</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
