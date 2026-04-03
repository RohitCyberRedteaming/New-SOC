import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from './api';

// Core components
import Login from './Login';
import SOCDashboard from './components/SOCDashboard';
import Alerts from './components/Alerts';
import Incidents from './components/Incidents';
import Chat from './components/Chat';
import ThreatIntel from './components/ThreatIntel';
import MITRE from './components/MITRE';
import DarkWeb from './components/DarkWeb';
import UEBA from './components/UEBA';
import Compliance from './components/Compliance';
import Voice from './components/Voice';
import Settings from './components/Settings';
import UserManagement from './components/UserManagement';

// New dashboards
import VulnerabilityScanner from './components/VulnerabilityScanner';
import SOARDashboard from './components/SOARDashboard';
import ThreatHunting from './components/ThreatHunting';
import AutoRemediation from './components/AutoRemediation';
import AdvancedReports from './components/AdvancedReports';
import LogIngestion from './components/LogIngestion';
import OpenSourceIntegrations from './components/OpenSourceIntegrations';

const CSS_APP = `
*{box-sizing:border-box;margin:0;padding:0;}
html,body,#root{height:100%;background:#06080f;}
.app-shell{display:grid;grid-template-rows:1fr;height:100vh;}
.app-content{overflow-y:auto;height:100vh;}
.app-content::-webkit-scrollbar{width:5px;}
.app-content::-webkit-scrollbar-thumb{background:rgba(0,212,255,.2);border-radius:3px;}
`;

function injectAppCSS(){
  if(document.getElementById('app-css'))return;
  const s=document.createElement('style');s.id='app-css';s.textContent=CSS_APP;document.head.appendChild(s);
}

function App() {
  injectAppCSS();
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const wsRef = useRef(null);

  // Check auth on load
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      api.get('/api/auth/me')
        .then(r => { setUser(r.data); setLoading(false); })
        .catch(() => { localStorage.removeItem('access_token'); setLoading(false); });
    } else {
      setLoading(false);
    }
  }, []);

  // WebSocket
  useEffect(() => {
    if (!user) return;
    const ws = new WebSocket(`ws://localhost:8000/ws/${user.tenant_id}/${user.id}`);
    ws.onopen = () => console.log('WS connected');
    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === 'new_alert') {
          // Could show notification
        }
      } catch {}
    };
    ws.onerror = () => {};
    wsRef.current = ws;
    return () => ws.close();
  }, [user]);

  const handleLogin = useCallback((userData, token) => {
    localStorage.setItem('access_token', token);
    setUser(userData);
    setPage('dashboard');
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('access_token');
    setUser(null);
    setPage('dashboard');
  }, []);

  if (loading) {
    return (
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#06080f',color:'#00d4ff',fontFamily:'Share Tech Mono,monospace',gap:14}}>
        <div style={{width:24,height:24,border:'2px solid rgba(0,212,255,.2)',borderTopColor:'#00d4ff',borderRadius:'50%',animation:'spin .6s linear infinite'}}/>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        ThirdEYE AI SOC — Loading...
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  // Dashboard gets full page — it has its own nav
  if (page === 'dashboard') {
    return <SOCDashboard user={user} onNavigate={setPage} onLogout={handleLogout} />;
  }

  const renderPage = () => {
    switch(page) {
      case 'alerts':          return <Alerts user={user} />;
      case 'incidents':       return <Incidents user={user} />;
      case 'chat':            return <Chat user={user} />;
      case 'threat-intel':    return <ThreatIntel />;
      case 'mitre':           return <MITRE />;
      case 'darkweb':         return <DarkWeb />;
      case 'ueba':            return <UEBA />;
      case 'compliance':      return <Compliance />;
      case 'voice':           return <Voice />;
      case 'settings':        return <Settings user={user} onLogout={handleLogout} />;
      case 'users':           return <UserManagement user={user} />;
      // New dashboards
      case 'scanner':         return <VulnerabilityScanner />;
      case 'soar':            return <SOARDashboard />;
      case 'threat-hunt':     return <ThreatHunting />;
      case 'remediation':     return <AutoRemediation />;
      case 'reports':         return <AdvancedReports user={user} />;
      case 'log-ingestion':   return <LogIngestion />;
      case 'integrations':    return <OpenSourceIntegrations />;
      default:                return <Alerts user={user} />;
    }
  };

  return (
    <div className="app-content">
      {/* Back to Dashboard button */}
      <div style={{position:'fixed',top:10,left:10,zIndex:9999}}>
        <button
          onClick={()=>setPage('dashboard')}
          style={{padding:'6px 14px',background:'rgba(0,212,255,.1)',border:'1px solid rgba(0,212,255,.3)',color:'#00d4ff',borderRadius:6,fontSize:10,cursor:'pointer',fontFamily:'Share Tech Mono,monospace',letterSpacing:'1px'}}>
          ← AI Command Centre
        </button>
      </div>
      {renderPage()}
    </div>
  );
}

export default App;
