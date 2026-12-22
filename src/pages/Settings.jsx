import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Save, Loader2, Plus, Trash2, LogOut } from 'lucide-react';

const fetchSettings = async () => {
  const querySnapshot = await getDocs(collection(db, 'settings'));
  const globalSettings = querySnapshot.docs.find(doc => doc.id === 'global');
  return globalSettings ? globalSettings.data() : { storeName: 'Alizay Baking', currency: 'PKR' };
};

const Settings = () => {
  const { data: settingsData, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: fetchSettings
  });

  const [settings, setSettings] = useState({
    storeName: '',
    email: '',
    phone: '',
    whatsapp: '',
    instagram: '',
    facebook: '',
    currency: 'PKR',
    openTime: '09:00',
    closeTime: '21:00',
    customPricingTiers: []
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (settingsData) {
      let tiers = settingsData.customPricingTiers;
      if (!tiers || !Array.isArray(tiers)) {
        // Fallback to legacy fields if pricing tiers aren't set up yet
        tiers = [
          { id: 'sponge', name: 'Standard Sponge/Cream', price: Number(settingsData.customSpongePrice) || 1200 },
          { id: 'premium', name: 'Premium Flavors (Lotus, Velvet)', price: Number(settingsData.customPremiumPrice) || 1500 },
          { id: 'fondant', name: 'Fondant Art Customization', price: Number(settingsData.customFondantPrice) || 2000 },
          { id: 'sculpted', name: '3D / Sculpted Cakes', price: Number(settingsData.customSculptedPrice) || 2500 }
        ];
      }
      setSettings(prev => ({ ...prev, ...settingsData, customPricingTiers: tiers }));
    }
  }, [settingsData]);

  const handleUpdateTier = (id, field, value) => {
    setSettings(prev => {
      const updatedTiers = prev.customPricingTiers.map(tier => {
        if (tier.id === id) {
          return { ...tier, [field]: value };
        }
        return tier;
      });
      return { ...prev, customPricingTiers: updatedTiers };
    });
  };

  const handleAddTier = () => {
    const newId = `tier_${Date.now()}`;
    setSettings(prev => ({
      ...prev,
      customPricingTiers: [
        ...prev.customPricingTiers,
        { id: newId, name: 'New Cake Pricing Option', price: 1000 }
      ]
    }));
  };

  const handleDeleteTier = (id) => {
    setSettings(prev => ({
      ...prev,
      customPricingTiers: prev.customPricingTiers.filter(tier => tier.id !== id)
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'global'), settings);
      alert('Settings saved successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem' }}>Store Settings</h1>
        <p style={{ color: 'var(--color-text-muted)' }}>Manage global application settings and configuration.</p>
      </div>
      
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
        </div>
      ) : (
        <div className="glass" style={{ padding: '2rem', maxWidth: '800px' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>General Information</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Store Name</label>
                <input 
                  type="text" 
                  value={settings.storeName || ''} 
                  onChange={(e) => setSettings({...settings, storeName: e.target.value})}
                  className="glass" 
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Contact Email</label>
                <input 
                  type="email" 
                  value={settings.email || ''} 
                  onChange={(e) => setSettings({...settings, email: e.target.value})}
                  className="glass" 
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Phone Number</label>
                <input 
                  type="text" 
                  value={settings.phone || ''} 
                  onChange={(e) => setSettings({...settings, phone: e.target.value})}
                  className="glass" 
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Currency</label>
                <select 
                  className="glass" 
                  value={settings.currency || 'PKR'}
                  onChange={(e) => setSettings({...settings, currency: e.target.value})}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }}
                >
                  <option value="PKR">PKR (Rs)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: '2rem', marginTop: '2rem', borderTop: '1px solid var(--glass-border)', paddingTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Social Media Links</h3>
              <button className="btn btn-primary" onClick={handleSave} disabled={isSaving} style={{ padding: '0.4rem 1rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center' }}>
                {isSaving ? <Loader2 className="animate-spin" size={16} /> : <><Save size={16} style={{ marginRight: '6px' }} /> Save Links</>}
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>WhatsApp Number</label>
                <input 
                  type="text" 
                  value={settings.whatsapp || ''} 
                  onChange={(e) => setSettings({...settings, whatsapp: e.target.value})}
                  className="glass" 
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                  placeholder="e.g. +923000000000"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Instagram Link</label>
                <input 
                  type="text" 
                  value={settings.instagram || ''} 
                  onChange={(e) => setSettings({...settings, instagram: e.target.value})}
                  className="glass" 
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                  placeholder="https://instagram.com/alizaybaking"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Facebook Link</label>
                <input 
                  type="text" 
                  value={settings.facebook || ''} 
                  onChange={(e) => setSettings({...settings, facebook: e.target.value})}
                  className="glass" 
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                  placeholder="https://facebook.com/alizaybaking"
                />
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: '2rem', marginTop: '2rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Business Hours</h3>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <span style={{ width: '120px' }}>Monday - Sunday</span>
              <input 
                type="time" 
                value={settings.openTime || '09:00'} 
                onChange={(e) => setSettings({...settings, openTime: e.target.value})}
                className="glass" 
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--glass-border)' }} 
              />
              <span>to</span>
              <input 
                type="time" 
                value={settings.closeTime || '21:00'} 
                onChange={(e) => setSettings({...settings, closeTime: e.target.value})}
                className="glass" 
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--glass-border)' }} 
              />
            </div>
          </div>

          <div style={{ marginBottom: '2rem', marginTop: '2rem', borderTop: '1px solid var(--glass-border)', paddingTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0, color: 'var(--color-primary)' }}>Custom Cake Pricing (per pound)</h3>
              <button 
                type="button"
                className="btn btn-secondary" 
                onClick={handleAddTier}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
              >
                <Plus size={16} /> Add Pricing Option
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {settings.customPricingTiers && settings.customPricingTiers.map((tier, index) => (
                <div 
                  key={tier.id} 
                  style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 180px 50px', 
                    gap: '1rem', 
                    alignItems: 'end',
                    padding: '1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    background: 'rgba(255, 255, 255, 0.02)'
                  }}
                >
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Option Name</label>
                    <input 
                      type="text" 
                      value={tier.name} 
                      onChange={(e) => handleUpdateTier(tier.id, 'name', e.target.value)}
                      className="glass" 
                      style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                      placeholder="e.g. Standard Sponge/Cream"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Price (PKR/lb)</label>
                    <input 
                      type="number" 
                      value={tier.price} 
                      onChange={(e) => handleUpdateTier(tier.id, 'price', Number(e.target.value))}
                      className="glass" 
                      style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--glass-border)', borderRadius: '8px', outline: 'none' }} 
                      placeholder="Price"
                    />
                  </div>
                  <button 
                    type="button"
                    onClick={() => handleDeleteTier(tier.id)}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      height: '42px', 
                      width: '42px', 
                      borderRadius: '8px', 
                      border: '1px solid #FF3B30', 
                      background: 'rgba(255, 59, 48, 0.1)', 
                      color: '#FF3B30',
                      cursor: 'pointer',
                      transition: '0.2s',
                      outline: 'none'
                    }}
                    title="Delete Option"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              {(!settings.customPricingTiers || settings.customPricingTiers.length === 0) && (
                <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: '1.5rem' }}>No custom cake pricing options configured. Click "Add Pricing Option" to create one.</p>
              )}
            </div>
          </div>

          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="animate-spin" size={18} /> : <><Save size={18} /> Save Settings</>}
          </button>

          <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid var(--glass-border)' }}>
            <h3 style={{ marginBottom: '1rem', color: '#db7093' }}>Account Actions</h3>
            <button 
              onClick={async () => {
                try {
                  const { signOut } = await import('firebase/auth');
                  const { auth } = await import('../firebase/config');
                  await signOut(auth);
                } catch (err) {
                  console.error('Logout error', err);
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.8rem 1.5rem',
                backgroundColor: '#ffe4e6',
                color: '#be123c',
                border: '1px solid #fecdd3',
                borderRadius: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 4px 12px rgba(225, 29, 72, 0.1)',
                fontFamily: 'Outfit, sans-serif'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor = '#fecdd3';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = '#ffe4e6';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <LogOut size={18} />
              Sign Out of Admin Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
