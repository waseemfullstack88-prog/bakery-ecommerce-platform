import { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, query, orderBy, limit, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Bell, Send, Loader2, ShieldAlert, Trash2 } from 'lucide-react';

const Notifications = () => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState('All Users');
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState(null);

  const [alerts, setAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(true);

  // Subscribe to recent system notifications
  useEffect(() => {
    const q = query(
      collection(db, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAlerts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setAlertsLoading(false);
    }, (error) => {
      console.error("Alerts subscription error:", error);
      setAlertsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleBroadcast = async () => {
    if (!title || !body) return alert('Please enter title and body');
    setIsSending(true);
    setStatus(null);
    try {
      await addDoc(collection(db, 'notifications'), {
        title,
        body,
        audience,
        userId: 'all',
        type: 'promo',
        createdAt: serverTimestamp(),
        sent: false // Cloud function will pick this up and send FCM, then mark true
      });
      setStatus('Notification queued for broadcast!');
      setTitle('');
      setBody('');
    } catch (err) {
      console.error(err);
      setStatus('Failed to queue notification.');
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteAlert = async (id) => {
    if (window.confirm("Are you sure you want to delete this notification?")) {
      try {
        await deleteDoc(doc(db, 'notifications', id));
      } catch (err) {
        console.error("Failed to delete notification:", err);
        alert("Failed to delete notification");
      }
    }
  };

  const getAlertEmoji = (type) => {
    switch (type) {
      case 'custom_order': return '🍰';
      case 'order': return '📦';
      case 'chat': return '💬';
      default: return '📢';
    }
  };

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '3rem' }}>
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>Notifications & System Alerts</h1>
        <p style={{ color: 'var(--color-text-muted)' }}>Send announcements to mobile app users and monitor real-time system alerts.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '2rem' }}>
        
        {/* Left Side: Broadcast Form */}
        <div className="glass" style={{ padding: '2rem', borderRadius: '12px', height: 'fit-content' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={20} color="var(--color-primary)" /> Broadcast to App
          </h2>

          {status && (
            <div style={{ marginBottom: '1.25rem', padding: '0.75rem', borderRadius: '8px', background: 'rgba(34,197,94,0.1)', color: '#15803d', fontSize: '0.85rem' }}>
              {status}
            </div>
          )}

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>Notification Title</label>
            <input 
              type="text" 
              placeholder="e.g. Weekend Special!" 
              className="glass" 
              style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>Message Body</label>
            <textarea 
              rows="4" 
              placeholder="Enter message text..." 
              className="glass" 
              style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            ></textarea>
          </div>
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>Target Audience</label>
            <select 
              className="glass" 
              style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none', background: 'white' }}
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
            >
              <option>All Users</option>
              <option>Active in last 30 days</option>
              <option>Has orders &gt; 5</option>
            </select>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
            onClick={handleBroadcast}
            disabled={isSending}
          >
            {isSending ? <Loader2 className="animate-spin" size={18} /> : <><Send size={18} /> Broadcast Notification</>}
          </button>
        </div>

        {/* Right Side: Alerts log */}
        <div className="glass" style={{ padding: '2rem', borderRadius: '12px', display: 'flex', flexDirection: 'column', maxHeight: '75vh' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <ShieldAlert size={20} color="#f59e0b" /> Real-time System Alerts
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
              A complete history log of all automated customer updates, incoming admin alerts, and broadcasts.
            </p>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {alertsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                <Loader2 className="animate-spin" size={30} color="var(--color-primary)" />
              </div>
            ) : alerts.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '3rem' }}>No system alerts log found.</div>
            ) : (
              alerts.map((alertItem) => {
                const dateStr = alertItem.createdAt ? (alertItem.createdAt.toDate ? alertItem.createdAt.toDate().toLocaleString() : new Date(alertItem.createdAt).toLocaleString()) : 'N/A';
                const isSystemBroadcast = alertItem.userId === 'all';
                return (
                  <div 
                    key={alertItem.id}
                    style={{
                      padding: '1rem',
                      background: isSystemBroadcast ? 'rgba(59, 130, 246, 0.05)' : 'rgba(255,255,255,0.4)',
                      borderLeft: isSystemBroadcast ? '4px solid var(--color-primary)' : '4px solid #f59e0b',
                      borderRadius: '8px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      color: '#1e293b'
                    }}
                  >
                    <span style={{ fontSize: '1.5rem' }}>{getAlertEmoji(alertItem.type)}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <strong style={{ fontSize: '0.95rem' }}>{alertItem.title}</strong>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{dateStr}</span>
                          <button 
                            onClick={() => handleDeleteAlert(alertItem.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '2px', display: 'flex' }}
                            title="Delete notification"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#475569', margin: 0 }}>{alertItem.body}</p>
                      {isSystemBroadcast && (
                        <span style={{ 
                          fontSize: '0.7rem', 
                          background: 'rgba(59,130,246,0.15)', 
                          color: 'var(--color-primary)', 
                          padding: '2px 6px', 
                          borderRadius: '4px',
                          display: 'inline-block',
                          marginTop: '6px',
                          fontWeight: 'bold'
                        }}>
                          Audience: {alertItem.audience || 'All'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Notifications;
