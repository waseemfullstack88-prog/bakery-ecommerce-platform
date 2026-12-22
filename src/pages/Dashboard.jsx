import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, orderBy, query, limit, doc, getDoc, onSnapshot, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import { Coins, ShoppingBag, Users, Loader2, TrendingUp, Download, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import './Dashboard.css';

const fetchDashboardMetrics = async () => {
  // Query 100 recent orders to aggregate data
  const ordersSnap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100)));
  const usersSnap = await getDocs(collection(db, 'users'));

  const orders = ordersSnap.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));

  const usersCount = usersSnap.docs.length;

  // Calculate metrics
  let totalRevenue = 0;
  let completedOrdersCount = 0;
  
  orders.forEach(order => {
    if (order.status === 'delivered') {
      completedOrdersCount += 1;
    }
    
    // Revenue logic: COD only on delivery, prepaid on any non-cancelled status
    let isRevenue = false;
    if (order.status !== 'cancelled' && order.status !== 'rejected') {
      if (order.paymentMethod === 'cod' || !order.paymentMethod) {
        isRevenue = (order.status === 'delivered');
      } else {
        isRevenue = true;
      }
    }

    if (isRevenue) {
      totalRevenue += Number(order.totalAmount || 0);
    }
  });

  const successRate = orders.length > 0 
    ? parseFloat(((completedOrdersCount / orders.length) * 100).toFixed(1))
    : 0;

  // Resolve customer names for the 5 most recent orders
  const recentOrdersRaw = orders.slice(0, 5);
  const uniqueUserIds = [...new Set(recentOrdersRaw.map(o => o.userId).filter(id => id && id !== 'guest'))];
  
  const userMap = {};
  if (uniqueUserIds.length > 0) {
    const userDocs = await Promise.all(
      uniqueUserIds.map(id => getDoc(doc(db, 'users', id)))
    );
    userDocs.forEach(snap => {
      if (snap.exists()) {
        const data = snap.data();
        userMap[snap.id] = data.name || data.displayName;
      }
    });
  }

  const recentOrders = recentOrdersRaw.map(order => ({
    ...order,
    customerName: order.userId === 'guest' || !order.userId 
      ? (order.userName || 'Guest') 
      : (userMap[order.userId] || order.userName || 'Guest')
  }));

  // Generate trend data for the last 7 days
  const trendDataMap = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    trendDataMap[dateStr] = { date: dateStr, revenue: 0, orders: 0 };
  }

  orders.forEach(order => {
    let dateObj;
    if (order.createdAt?.toDate) {
      dateObj = order.createdAt.toDate();
    } else if (order.createdAt?.seconds) {
      dateObj = new Date(order.createdAt.seconds * 1000);
    } else if (order.createdAt) {
      dateObj = new Date(order.createdAt);
    }

    if (dateObj) {
      const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (trendDataMap[dateStr]) {
        trendDataMap[dateStr].orders += 1;
        
        // Revenue logic: COD only on delivery, prepaid on any non-cancelled status
        let isRevenue = false;
        if (order.status !== 'cancelled' && order.status !== 'rejected') {
          if (order.paymentMethod === 'cod' || !order.paymentMethod) {
            isRevenue = (order.status === 'delivered');
          } else {
            isRevenue = true;
          }
        }

        if (isRevenue) {
          trendDataMap[dateStr].revenue += Number(order.totalAmount || 0);
        }
      }
    }
  });

  const trendData = Object.values(trendDataMap);

  return {
    revenue: totalRevenue,
    ordersCount: orders.length,
    completedOrdersCount,
    successRate,
    usersCount,
    recentOrders,
    trendData,
    rawOrders: orders
  };
};

const Dashboard = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard_metrics'],
    queryFn: fetchDashboardMetrics
  });

  const [sliders, setSliders] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isAddingSlider, setIsAddingSlider] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const q = query(collection(db, 'homeSliders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSliders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleAddSlider = async () => {
    if (!selectedFile) return;
    setIsAddingSlider(true);
    try {
      // Extremely fast compression to Base64 String, bypassing Firebase Storage entirely!
      const base64Image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.readAsDataURL(selectedFile);
        reader.onload = (event) => {
          const img = new Image();
          img.onerror = reject;
          img.src = event.target.result;
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              const MAX_WIDTH = 800; // Small size for instant load
              const MAX_HEIGHT = 800;
              let width = img.width;
              let height = img.height;

              if (width > height) {
                if (width > MAX_WIDTH) {
                  height *= MAX_WIDTH / width;
                  width = MAX_WIDTH;
                }
              } else {
                if (height > MAX_HEIGHT) {
                  width *= MAX_HEIGHT / height;
                  height = MAX_HEIGHT;
                }
              }

              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, width, height);
              // Convert directly to highly compressed JPEG base64 string
              resolve(canvas.toDataURL('image/jpeg', 0.6)); 
            } catch (err) {
              reject(err);
            }
          };
        };
      });

      // Save directly to Firestore as a string! No Firebase Storage needed.
      await addDoc(collection(db, 'homeSliders'), {
        imageUrl: base64Image,
        createdAt: serverTimestamp()
      });
      
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error adding slider:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      setIsAddingSlider(false);
    }
  };

  const handleDeleteSlider = async (id) => {
    if (!window.confirm('Remove this image from the customer app slider?')) return;
    try {
      await deleteDoc(doc(db, 'homeSliders', id));
    } catch (error) {
      console.error('Error deleting slider:', error);
      alert('Failed to delete slider image.');
    }
  };

  return (
    <div className="dashboard animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', alignItems: 'center' }}>
        <div>
          <h1>Dashboard Overview</h1>
          <p>Welcome back, Admin. Here's what's happening today.</p>
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card glass">
              <div className="stat-icon-wrapper green">
                <Coins size={24} />
              </div>
              <div className="stat-details">
                <h3>Revenue (Recent)</h3>
                <div className="stat-value">PKR {data?.revenue?.toLocaleString()}</div>
                <div className="stat-change positive">From delivered orders</div>
              </div>
            </div>
            
            <div className="stat-card glass">
              <div className="stat-icon-wrapper blue">
                <ShoppingBag size={24} />
              </div>
              <div className="stat-details">
                <h3>Orders Completed</h3>
                <div className="stat-value">{data?.completedOrdersCount} / {data?.ordersCount}</div>
                <div className="stat-change positive">Delivered vs total</div>
              </div>
            </div>

            <div className="stat-card glass">
              <div className="stat-icon-wrapper purple">
                <TrendingUp size={24} />
              </div>
              <div className="stat-details">
                <h3>Success Rate</h3>
                <div className="stat-value">{data?.successRate}%</div>
                <div className="stat-change positive">Order completion rate</div>
              </div>
            </div>

            <div className="stat-card glass">
              <div className="stat-icon-wrapper orange">
                <Users size={24} />
              </div>
              <div className="stat-details">
                <h3>Total Customers</h3>
                <div className="stat-value">{data?.usersCount}</div>
                <div className="stat-change positive">Registered accounts</div>
              </div>
            </div>
          </div>

          <div className="charts-grid">
            <div className="chart-card glass">
              <div className="card-header">
                <h3>Sales & Order Trends (Last 7 Days)</h3>
              </div>
              <div className="chart-container" style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data?.trendData}
                    margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#db7093" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#db7093" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3a9ad9" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3a9ad9" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.15)" />
                    <XAxis dataKey="date" stroke="var(--color-text-muted)" fontSize={12} tickLine={false} />
                    <YAxis yAxisId="left" stroke="#db7093" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `PKR ${v}`} />
                    <YAxis yAxisId="right" orientation="right" stroke="#3a9ad9" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v} ord`} />
                    <Tooltip 
                      contentStyle={{ 
                        background: 'rgba(255, 255, 255, 0.95)', 
                        border: '1px solid var(--glass-border)', 
                        borderRadius: 'var(--radius-sm)',
                        fontFamily: 'Outfit'
                      }} 
                    />
                    <Legend wrapperStyle={{ fontFamily: 'Outfit', fontSize: 12 }} />
                    <Area yAxisId="left" type="monotone" dataKey="revenue" name="Revenue (PKR)" stroke="#db7093" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2} />
                    <Area yAxisId="right" type="monotone" dataKey="orders" name="Orders Count" stroke="#3a9ad9" fillOpacity={0.1} fill="url(#colorOrders)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="dashboard-content">
            <div className="glass recent-orders">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Recent Orders</h3>
              </div>
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Customer Name</th>
                      <th>Total Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.recentOrders?.map((order) => (
                      <tr key={order.id}>
                        <td className="font-semibold">
                          {order.customerName}
                          <div style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                            {order.fulfillmentType === 'pickup' ? '🏪 Pickup' : '🚚 Delivery'}
                          </div>
                        </td>
                        <td>PKR {order.totalAmount?.toLocaleString()}</td>
                        <td>
                          <span className={`badge ${
                            order.status === 'delivered' ? 'badge-success' :
                            order.status === 'cancelled' || order.status === 'rejected' ? 'badge-danger' :
                            order.status === 'pending' || order.status === 'waiting_for_approval' ? 'badge-warning' :
                            'badge-primary'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {(!data?.recentOrders || data.recentOrders.length === 0) && (
                      <tr>
                        <td colSpan="3" style={{ textAlign: 'center', padding: '2rem' }}>No recent orders.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="dashboard-content" style={{ marginTop: '2rem' }}>
            <div className="glass recent-orders" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ImageIcon size={20} className="text-primary" /> App Sliders Gallery
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
                    Manage the image slideshow that appears below "Today's Offers" in the Customer App.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                <input 
                  type="file" 
                  accept="image/*"
                  ref={fileInputRef}
                  style={{ flex: 1, padding: '10px 14px', border: '1px dashed var(--color-primary)', borderRadius: '8px', cursor: 'pointer' }}
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file && file.type.startsWith('image/')) {
                      setSelectedFile(file);
                    } else {
                      alert('Please select a valid image file');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }
                  }}
                />
                <button 
                  className="btn btn-primary" 
                  onClick={handleAddSlider} 
                  disabled={isAddingSlider || !selectedFile}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  {isAddingSlider ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                  {isAddingSlider ? 'Uploading...' : 'Upload Image'}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                {sliders.map(slider => (
                  <div key={slider.id} style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--glass-border)', height: '140px' }}>
                    <img src={slider.imageUrl} alt="Slider" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button 
                      onClick={() => handleDeleteSlider(slider.id)}
                      style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {sliders.length === 0 && (
                  <div style={{ gridColumn: '1 / -1', padding: '1rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                    
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
