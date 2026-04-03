import React, { useState, useEffect } from 'react';
import api from '../api';

/* ─── Role Definitions ────────────────────────────────────────────────────── */
const ROLES = {
  super_admin: {
    label: 'Super Admin',
    color: '#9945ff',
    bg: '#f5f3ff',
    description: 'Full platform access — all tenants, all features, user management',
    permissions: [
      'manage:tenants', 'manage:users', 'manage:integrations',
      'read:all', 'write:all', 'delete:all',
      'view:audit_logs', 'run:playbooks', 'manage:rules',
      'manage:agents', 'access:vapt', 'export:reports',
    ],
  },
  admin: {
    label: 'Admin',
    color: '#2563eb',
    bg: '#eff6ff',
    description: 'Tenant admin — manage users, all SOC operations, no tenant creation',
    permissions: [
      'manage:users', 'manage:integrations',
      'read:all', 'write:alerts', 'write:incidents',
      'view:audit_logs', 'run:playbooks', 'manage:agents',
      'access:vapt', 'export:reports',
    ],
  },
  analyst: {
    label: 'Analyst',
    color: '#0891b2',
    bg: '#ecfeff',
    description: 'SOC analyst — investigate alerts, manage incidents, run hunts',
    permissions: [
      'read:alerts', 'read:incidents', 'read:threat_intel',
      'read:ueba', 'read:compliance', 'write:alert_notes',
      'update:alert_status', 'update:incident_status',
      'run:playbooks', 'access:vapt',
    ],
  },
  soc_manager: {
    label: 'SOC Manager',
    color: '#16a34a',
    bg: '#f0fdf4',
    description: 'Team lead — manage analysts, approve playbooks, view all',
    permissions: [
      'read:all', 'write:alerts', 'write:incidents',
      'manage:analysts', 'run:playbooks', 'view:audit_logs',
      'export:reports',
    ],
  },
  viewer: {
    label: 'Read Only',
    color: '#64748b',
    bg: '#f8fafc',
    description: 'View-only access to dashboard and alerts — no modifications',
    permissions: [
      'read:alerts', 'read:incidents', 'read:threat_intel', 'read:dashboard',
    ],
  },
};

const ALL_PERMISSIONS = [
  { group: 'Platform', perms: ['manage:tenants', 'manage:users', 'manage:integrations', 'manage:rules', 'manage:agents'] },
  { group: 'Data Access', perms: ['read:all', 'read:alerts', 'read:incidents', 'read:threat_intel', 'read:ueba', 'read:compliance', 'read:dashboard'] },
  { group: 'Write Operations', perms: ['write:all', 'write:alerts', 'write:incidents', 'write:alert_notes', 'update:alert_status', 'update:incident_status'] },
  { group: 'Actions', perms: ['run:playbooks', 'delete:all', 'manage:analysts', 'view:audit_logs', 'access:vapt', 'export:reports'] },
];

const CSS = `
.um-root { font-family:'Inter',sans-serif; color:#1e293b; }
.um-tabs { display:flex; gap:4px; margin-bottom:24px; border-bottom:1px solid #e2e8f0; }
.um-tab { padding:10px 20px; cursor:pointer; font-size:13px; font-weight:500; color:#64748b; border-bottom:2px solid transparent; transition:all .15s; }
.um-tab:hover { color:#1e293b; }
.um-tab.on { color:#2563eb; border-bottom-color:#2563eb; font-weight:600; }
.um-card { background:white; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,.06); }
.um-card-hdr { display:flex; align-items:center; justify-content:space-between; padding:16px 20px; border-bottom:1px solid #e2e8f0; background:#f8fafc; }
.um-card-title { font-size:14px; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:8px; }
.um-table { width:100%; border-collapse:collapse; }
.um-table th { font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.5px; color:#64748b; padding:10px 16px; text-align:left; background:#f8fafc; border-bottom:1px solid #e2e8f0; }
.um-table td { padding:13px 16px; border-bottom:1px solid #f1f5f9; font-size:13px; vertical-align:middle; }
.um-table tr:hover td { background:#f8fafc; }
.um-table tr:last-child td { border-bottom:none; }
.um-role-pill { display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; }
.um-btn { display:inline-flex; align-items:center; gap:5px; padding:7px 14px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; border:none; transition:all .15s; font-family:'Inter',sans-serif; }
.um-btn-primary { background:#2563eb; color:white; } .um-btn-primary:hover { background:#1d4ed8; }
.um-btn-danger { background:#dc2626; color:white; } .um-btn-danger:hover { background:#b91c1c; }
.um-btn-ghost { background:#f1f5f9; color:#475569; border:1px solid #e2e8f0; } .um-btn-ghost:hover { background:#e2e8f0; }
.um-btn-sm { padding:4px 10px; font-size:11px; }
.um-modal-bg { position:fixed; inset:0; background:rgba(0,0,0,.5); z-index:1000; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px); }
.um-modal { background:white; border-radius:16px; padding:28px; width:640px; max-width:95vw; max-height:90vh; overflow-y:auto; box-shadow:0 25px 50px rgba(0,0,0,.15); }
.um-modal-title { font-size:18px; font-weight:700; margin-bottom:20px; display:flex; align-items:center; justify-content:space-between; }
.um-field { margin-bottom:16px; }
.um-label { display:block; font-size:12px; font-weight:600; color:#374151; margin-bottom:6px; text-transform:uppercase; letter-spacing:.5px; }
.um-input { width:100%; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:9px 14px; color:#1e293b; font-size:13px; outline:none; transition:border-color .15s; font-family:'Inter',sans-serif; box-sizing:border-box; }
.um-input:focus { border-color:#2563eb; background:white; box-shadow:0 0 0 3px rgba(37,99,235,.1); }
.um-select { appearance:none; cursor:pointer; }
.um-role-card { border:2px solid #e2e8f0; border-radius:10px; padding:14px; cursor:pointer; transition:all .2s; margin-bottom:8px; }
.um-role-card:hover { border-color:#93c5fd; background:#eff6ff; }
.um-role-card.on { border-color:#2563eb; background:#eff6ff; }
.um-role-card-top { display:flex; align-items:center; gap:10px; margin-bottom:6px; }
.um-role-name { font-size:13px; font-weight:700; }
.um-role-desc { font-size:12px; color:#64748b; }
.um-perm-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:6px; margin-top:8px; }
.um-perm { display:flex; align-items:center; gap:6px; font-size:11px; color:#374151; }
.um-perm-check { width:14px; height:14px; border-radius:3px; border:1px solid #d1d5db; display:flex; align-items:center; justify-content:center; font-size:9px; flex-shrink:0; }
.um-perm-check.on { background:#2563eb; border-color:#2563eb; color:white; }
.um-status-dot { width:8px; height:8px; border-radius:50%; display:inline-block; }
.um-perm-group { margin-bottom:16px; }
.um-perm-group-title { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:#64748b; margin-bottom:8px; padding-bottom:4px; border-bottom:1px solid #f1f5f9; }
.um-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:20px; font-size:10px; font-weight:600; }
.um-2col { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
`;

function injectCSS() {
  if (document.getElementById('um-css')) return;
  const s = document.createElement('style'); s.id='um-css'; s.textContent=CSS;
  document.head.appendChild(s);
  const lf = document.createElement('link'); lf.rel='stylesheet';
  lf.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';
  document.head.appendChild(lf);
}

/* ─── Role Card ── */
function RoleCard({ roleId, selected, onClick }) {
  const role = ROLES[roleId];
  return (
    <div className={`um-role-card${selected?' on':''}`} onClick={onClick}>
      <div className="um-role-card-top">
        <span className="um-role-pill" style={{background:role.bg,color:role.color}}>{role.label}</span>
        {selected && <span style={{marginLeft:'auto',fontSize:12,color:'#2563eb',fontWeight:700}}>✓ Selected</span>}
      </div>
      <div className="um-role-desc">{role.description}</div>
      <div className="um-perm-grid" style={{marginTop:8}}>
        {role.permissions.slice(0,6).map(p=>(
          <div key={p} className="um-perm">
            <div className="um-perm-check on">✓</div>
            <span>{p}</span>
          </div>
        ))}
        {role.permissions.length > 6 && (
          <div className="um-perm" style={{color:'#2563eb',fontWeight:600}}>
            +{role.permissions.length-6} more permissions
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Create User Modal ── */
function CreateUserModal({ onClose, onCreated, currentUserRole }) {
  const [form, setForm] = useState({ username:'', email:'', password:'', full_name:'', role:'analyst' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canAssignRole = (role) => {
    if (currentUserRole === 'super_admin') return true;
    if (currentUserRole === 'admin') return !['super_admin'].includes(role);
    return false;
  };

  const handleSubmit = async () => {
    if (!form.username || !form.email || !form.password) {
      setError('Username, email and password are required'); return;
    }
    setLoading(true); setError('');
    try {
      await api.post('/api/users', form);
      onCreated();
      onClose();
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to create user');
    }
    setLoading(false);
  };

  return (
    <div className="um-modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="um-modal">
        <div className="um-modal-title">
          ➕ Create New User
          <button className="um-btn um-btn-ghost um-btn-sm" onClick={onClose}>✕ Close</button>
        </div>

        {error && <div style={{background:'#fef2f2',border:'1px solid #fecaca',color:'#dc2626',padding:'10px 14px',borderRadius:8,marginBottom:16,fontSize:13}}>{error}</div>}

        <div className="um-2col">
          <div className="um-field">
            <label className="um-label">Full Name</label>
            <input className="um-input" placeholder="John Smith" value={form.full_name} onChange={e=>setForm(f=>({...f,full_name:e.target.value}))}/>
          </div>
          <div className="um-field">
            <label className="um-label">Username *</label>
            <input className="um-input" placeholder="jsmith" value={form.username} onChange={e=>setForm(f=>({...f,username:e.target.value}))}/>
          </div>
        </div>

        <div className="um-field">
          <label className="um-label">Email Address *</label>
          <input className="um-input" type="email" placeholder="jsmith@company.com" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))}/>
        </div>

        <div className="um-field">
          <label className="um-label">Password *</label>
          <input className="um-input" type="password" placeholder="Min 8 characters" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))}/>
        </div>

        <div className="um-field">
          <label className="um-label">Role & Permissions</label>
          {Object.keys(ROLES).filter(r=>canAssignRole(r)).map(roleId=>(
            <RoleCard key={roleId} roleId={roleId} selected={form.role===roleId} onClick={()=>setForm(f=>({...f,role:roleId}))}/>
          ))}
        </div>

        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:20}}>
          <button className="um-btn um-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="um-btn um-btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading?'Creating..':'✓ Create User'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Edit Role Modal ── */
function EditRoleModal({ user, onClose, onUpdated, currentUserRole }) {
  const [selectedRole, setSelectedRole] = useState(user.role);
  const [loading, setLoading] = useState(false);

  const canAssignRole = (role) => {
    if (currentUserRole === 'super_admin') return true;
    if (currentUserRole === 'admin') return !['super_admin'].includes(role);
    return false;
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.patch(`/api/users/${user.id}`, { role: selectedRole });
      onUpdated();
      onClose();
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to update role');
    }
    setLoading(false);
  };

  return (
    <div className="um-modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="um-modal">
        <div className="um-modal-title">
          🔐 Edit Role: {user.username}
          <button className="um-btn um-btn-ghost um-btn-sm" onClick={onClose}>✕</button>
        </div>

        <div style={{background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:10,padding:14,marginBottom:20,fontSize:13}}>
          <strong>Current Role:</strong>{' '}
          <span className="um-role-pill" style={{background:ROLES[user.role]?.bg,color:ROLES[user.role]?.color}}>{ROLES[user.role]?.label||user.role}</span>
        </div>

        <div className="um-label" style={{marginBottom:10}}>Select New Role</div>
        {Object.keys(ROLES).filter(r=>canAssignRole(r)).map(roleId=>(
          <RoleCard key={roleId} roleId={roleId} selected={selectedRole===roleId} onClick={()=>setSelectedRole(roleId)}/>
        ))}

        <div style={{background:'#fefce8',border:'1px solid #fef08a',borderRadius:8,padding:12,marginTop:16,fontSize:12,color:'#854d0e'}}>
          ⚠️ Role change takes effect immediately. User may need to re-login for new permissions.
        </div>

        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:20}}>
          <button className="um-btn um-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="um-btn um-btn-primary" onClick={handleSave} disabled={loading}>
            {loading?'Saving..':'Save Role'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Role Permissions Reference ── */
function RolesReference() {
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))',gap:16}}>
        {Object.entries(ROLES).map(([roleId,role])=>(
          <div key={roleId} className="um-card">
            <div className="um-card-hdr">
              <div className="um-card-title">
                <span className="um-role-pill" style={{background:role.bg,color:role.color}}>{role.label}</span>
              </div>
            </div>
            <div style={{padding:16}}>
              <p style={{fontSize:12,color:'#64748b',marginBottom:14}}>{role.description}</p>
              {ALL_PERMISSIONS.map(pg=>{
                const has = pg.perms.filter(p=>role.permissions.includes(p));
                if (has.length===0) return null;
                return (
                  <div key={pg.group} className="um-perm-group">
                    <div className="um-perm-group-title">{pg.group}</div>
                    {has.map(p=>(
                      <div key={p} className="um-perm" style={{marginBottom:5}}>
                        <div className="um-perm-check on">✓</div>
                        <span style={{fontSize:12}}>{p}</span>
                      </div>
                    ))}
                    {pg.perms.filter(p=>!role.permissions.includes(p)).map(p=>(
                      <div key={p} className="um-perm" style={{marginBottom:5,opacity:.4}}>
                        <div className="um-perm-check">✗</div>
                        <span style={{fontSize:12,color:'#94a3b8',textDecoration:'line-through'}}>{p}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Component ── */
export default function UserManagement({ user: currentUser }) {
  injectCSS();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [search, setSearch] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const isAdmin = ['super_admin','admin'].includes(currentUser?.role);

  useEffect(()=>{ loadUsers(); },[]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const r = await api.get('/api/users');
      setUsers(r.data);
    } catch(e) { console.error(e); }
    setLoading(false);
  };

  const toggleActive = async (userId, isActive) => {
    if (!confirm(`${isActive?'Disable':'Enable'} this user?`)) return;
    try {
      await api.patch(`/api/users/${userId}`, { is_active: !isActive });
      loadUsers();
    } catch(e) { alert('Failed to update user'); }
  };

  const deleteUser = async (userId, username) => {
    if (!confirm(`Delete user "${username}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/users/${userId}`);
      loadUsers();
    } catch(e) { alert('Failed to delete user'); }
  };

  const filtered = users.filter(u =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <div style={{textAlign:'center',padding:'60px 20px',color:'#64748b'}}>
        <div style={{fontSize:40,marginBottom:16}}>🔒</div>
        <div style={{fontSize:18,fontWeight:700,marginBottom:8}}>Access Denied</div>
        <div>User management requires Admin or Super Admin role.</div>
      </div>
    );
  }

  return (
    <div className="um-root">
      {showCreate && <CreateUserModal onClose={()=>setShowCreate(false)} onCreated={loadUsers} currentUserRole={currentUser?.role}/>}
      {editUser && <EditRoleModal user={editUser} onClose={()=>setEditUser(null)} onUpdated={loadUsers} currentUserRole={currentUser?.role}/>}

      <div style={{marginBottom:24}}>
        <div style={{fontSize:22,fontWeight:800,marginBottom:4}}>👥 User Management</div>
        <div style={{fontSize:13,color:'#64748b'}}>Manage users, roles and permissions · Only Super Admin can create Super Admin accounts</div>
      </div>

      {/* Role summary pills */}
      <div style={{display:'flex',gap:10,marginBottom:20,flexWrap:'wrap'}}>
        {Object.entries(ROLES).map(([id,role])=>{
          const count = users.filter(u=>u.role===id).length;
          return (
            <div key={id} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 14px',background:role.bg,border:`1px solid ${role.color}33`,borderRadius:20}}>
              <span style={{fontSize:12,fontWeight:700,color:role.color}}>{role.label}</span>
              <span style={{background:role.color,color:'white',borderRadius:20,fontSize:10,fontWeight:700,padding:'1px 7px'}}>{count}</span>
            </div>
          );
        })}
      </div>

      <div className="um-tabs">
        {[['users','👥 Users'],['roles','🔐 Role Permissions'],['audit','📋 Audit Log']].map(([id,lbl])=>(
          <div key={id} className={`um-tab${tab===id?' on':''}`} onClick={()=>setTab(id)}>{lbl}</div>
        ))}
      </div>

      {/* USERS TAB */}
      {tab==='users' && (
        <div className="um-card">
          <div className="um-card-hdr">
            <div className="um-card-title">👥 All Users ({filtered.length})</div>
            <div style={{display:'flex',gap:10}}>
              <input
                style={{padding:'6px 12px',border:'1px solid #e2e8f0',borderRadius:8,fontSize:12,outline:'none',width:220,fontFamily:'Inter,sans-serif'}}
                placeholder="Search users..."
                value={search}
                onChange={e=>setSearch(e.target.value)}
              />
              <button className="um-btn um-btn-primary" onClick={()=>setShowCreate(true)}>+ Create User</button>
            </div>
          </div>

          {loading ? (
            <div style={{padding:40,textAlign:'center',color:'#64748b'}}>Loading users...</div>
          ) : (
            <table className="um-table">
              <thead>
                <tr>
                  <th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{textAlign:'center',padding:30,color:'#94a3b8'}}>No users found</td></tr>
                ) : filtered.map(u=>{
                  const role = ROLES[u.role];
                  const isCurrentUser = u.id === currentUser?.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <div style={{width:34,height:34,borderRadius:'50%',background:role?.bg||'#f1f5f9',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:700,color:role?.color||'#64748b',border:`2px solid ${role?.color||'#e2e8f0'}33`,flexShrink:0}}>
                            {(u.full_name||u.username||'?')[0].toUpperCase()}
                          </div>
                          <div>
                            <div style={{fontWeight:600,fontSize:13}}>{u.full_name||u.username} {isCurrentUser&&<span style={{fontSize:10,background:'#eff6ff',color:'#2563eb',padding:'1px 6px',borderRadius:10,fontWeight:700}}>YOU</span>}</div>
                            <div style={{fontSize:11,color:'#94a3b8',fontFamily:'monospace'}}>@{u.username}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{fontSize:12,color:'#475569'}}>{u.email}</td>
                      <td>
                        {role ? (
                          <span className="um-role-pill" style={{background:role.bg,color:role.color}}>{role.label}</span>
                        ) : (
                          <span style={{fontSize:12,color:'#94a3b8'}}>{u.role}</span>
                        )}
                      </td>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:6}}>
                          <div className="um-status-dot" style={{background:u.is_active?'#16a34a':'#dc2626'}}/>
                          <span style={{fontSize:12,color:u.is_active?'#16a34a':'#dc2626',fontWeight:600}}>{u.is_active?'Active':'Inactive'}</span>
                        </div>
                      </td>
                      <td style={{fontSize:11,color:'#94a3b8'}}>
                        {u.last_login?new Date(u.last_login).toLocaleString():'Never'}
                      </td>
                      <td>
                        <div style={{display:'flex',gap:6}}>
                          {!isCurrentUser && isAdmin && u.role!=='super_admin' && (
                            <button className="um-btn um-btn-ghost um-btn-sm" onClick={()=>setEditUser(u)}>✏️ Role</button>
                          )}
                          {!isCurrentUser && isAdmin && (
                            <button className="um-btn um-btn-ghost um-btn-sm" onClick={()=>toggleActive(u.id,u.is_active)}>
                              {u.is_active?'⏸ Disable':'▶ Enable'}
                            </button>
                          )}
                          {!isCurrentUser && isSuperAdmin && (
                            <button className="um-btn um-btn-danger um-btn-sm" onClick={()=>deleteUser(u.id,u.username)}>🗑️</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ROLES TAB */}
      {tab==='roles' && <RolesReference/>}

      {/* AUDIT LOG TAB */}
      {tab==='audit' && (
        <div className="um-card">
          <div className="um-card-hdr">
            <div className="um-card-title">📋 User Action Audit Log</div>
            <button className="um-btn um-btn-ghost um-btn-sm" onClick={async()=>{
              try { const r=await api.get('/api/audit-logs'); setAuditLogs(r.data||[]); } catch{}
            }}>🔄 Refresh</button>
          </div>
          {auditLogs.length===0 ? (
            <div style={{padding:40,textAlign:'center',color:'#94a3b8'}}>
              <div style={{fontSize:32,marginBottom:10}}>📋</div>
              Click Refresh to load audit logs
            </div>
          ) : (
            <table className="um-table">
              <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Resource</th><th>Status</th></tr></thead>
              <tbody>
                {auditLogs.map((log,i)=>(
                  <tr key={i}>
                    <td style={{fontSize:11,fontFamily:'monospace',color:'#64748b'}}>{log.created_at?new Date(log.created_at).toLocaleString():'—'}</td>
                    <td style={{fontWeight:500}}>{log.user_id||'system'}</td>
                    <td><code style={{background:'#f1f5f9',padding:'2px 6px',borderRadius:4,fontSize:11}}>{log.action}</code></td>
                    <td style={{fontSize:12,color:'#475569'}}>{log.resource_type} {log.resource_id&&`#${log.resource_id}`}</td>
                    <td><span className={`um-badge`} style={{background:log.status==='success'?'#f0fdf4':'#fef2f2',color:log.status==='success'?'#16a34a':'#dc2626'}}>{log.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
