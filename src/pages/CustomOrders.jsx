import { useState, useEffect } from 'react';
import { collection, doc, addDoc, updateDoc, onSnapshot, query, orderBy, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import { Eye, Loader2, MessageSquare, DollarSign, ArrowRight, X, Calendar, MapPin, User, ShoppingBag, Search } from 'lucide-react';

const CUSTOM_STATUS_MAP = {
  pending_review: { label: 'Pending Review 📝', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.15)' },
  under_discussion: { label: 'Under Discussion 💬', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  confirmed: { label: 'Order Confirmed 🎉', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  cancelled: { label: 'Cancelled ❌', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' }
};

const CustomOrders = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal and action states
  const [selectedReq, setSelectedReq] = useState(null);

  // Conversion Form states
  const [showConvertForm, setShowConvertForm] = useState(false);
  const [finalPrice, setFinalPrice] = useState('');
  const [finalWeight, setFinalWeight] = useState('');
  const [fulfillment, setFulfillment] = useState('delivery');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Rawalpindi');
  const [deliveryCharges, setDeliveryCharges] = useState('150');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('12 PM - 3 PM');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [orderNotes, setOrderNotes] = useState('');
  const [isConverting, setIsConverting] = useState(false);

  // Subscribe to custom orders list in real-time
  useEffect(() => {
    const q = query(collection(db, 'customOrders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      console.error("Error listening to custom orders:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleOpenDetails = (req) => {
    setSelectedReq(req);
    setFinalPrice('');
    setFinalWeight(req.weight || '2 lb');
    setShowConvertForm(false);
  };



  const handleStatusChange = async (reqId, newStatus) => {
    try {
      const customOrderRef = doc(db, 'customOrders', reqId);
      await updateDoc(customOrderRef, { status: newStatus });
      alert(`Status updated to ${newStatus.replace('_', ' ').toUpperCase()}`);
    } catch (e) {
      console.error(e);
      alert("Failed to update status.");
    }
  };

  const handleConvertOrder = async () => {
    if (!finalPrice || isNaN(Number(finalPrice))) {
      alert("Please enter a final price.");
      return;
    }
    if (!deliveryDate) {
      alert("Please select a delivery date.");
      return;
    }
    if (fulfillment === 'delivery' && !address.trim()) {
      alert("Please enter a delivery address.");
      return;
    }

    setIsConverting(true);
    try {
      const ordersRef = collection(db, 'orders');

      // Create new standard order document
      const orderData = {
        userId: selectedReq.userId,
        userName: selectedReq.userName || 'Customer',
        userPhone: selectedReq.userPhone || '',
        products: [
          {
            productId: 'custom_cake',
            productName: `Custom Cake (${selectedReq.flavor} / ${selectedReq.shape})`,
            quantity: 1,
            originalPrice: Number(finalPrice),
            discount: 0,
            customization: {
              shape: selectedReq.shape,
              layers: selectedReq.layers,
              weight: finalWeight,
              flavor: selectedReq.flavor,
              frosting: selectedReq.frosting,
              theme: selectedReq.theme || 'Not selected',
              decoration: selectedReq.decoration,
              message: selectedReq.message || '',
              font: selectedReq.font || 'Script',
              specialInstructions: selectedReq.specialInstructions || '',
              designImageUrl: selectedReq.designImageUrl || '',
              inspirationVideoUrl: selectedReq.inspirationVideoUrl || ''
            }
          }
        ],
        fulfillmentType: fulfillment,
        deliveryAddress: fulfillment === 'pickup' ? 'Bakery Pickup' : address,
        deliveryCity: fulfillment === 'pickup' ? 'Bakery Pickup' : city,
        deliveryDate,
        deliveryTime: timeSlot,
        deliveryFee: fulfillment === 'pickup' ? 0 : Number(deliveryCharges),
        totalAmount: Number(finalPrice) + (fulfillment === 'pickup' ? 0 : Number(deliveryCharges)),
        advancePaid: 0,
        paymentMethod,
        status: 'confirmed',
        isCustom: true,
        customOrderId: selectedReq.id,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const docRef = await addDoc(ordersRef, orderData);

      // Update custom order status to confirmed
      const customOrderRef = doc(db, 'customOrders', selectedReq.id);
      await updateDoc(customOrderRef, {
        status: 'confirmed',
        convertedOrderId: docRef.id
      });

      // Send chat message in user's thread
      const chatId = `chat_${selectedReq.userId}`;
      await addDoc(collection(db, `chats/${chatId}/messages`), {
        senderId: 'admin',
        senderName: 'Alizay Baking',
        text: `🎉 Custom cake request has been approved and confirmed as Order #${docRef.id.slice(0, 8).toUpperCase()}!\nDelivery/Collection Date: ${deliveryDate} (${timeSlot})`,
        messageType: 'text',
        timestamp: serverTimestamp(),
        isRead: false
      });

      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: `🎉 Custom order confirmed!`,
        lastMessageTime: serverTimestamp(),
        userUnread: increment(1)
      });

      // Send customer notification
      await addDoc(collection(db, 'notifications'), {
        userId: selectedReq.userId,
        title: 'Custom Cake Order Confirmed! 🎉',
        body: `Your custom cake request #${selectedReq.id.slice(0, 8).toUpperCase()} has been converted into a confirmed order. Delivery date: ${deliveryDate}.`,
        type: 'order',
        orderId: docRef.id,
        createdAt: serverTimestamp(),
        isRead: false
      });

      alert("Order created successfully!");
      setSelectedReq(null);
      setShowConvertForm(false);
    } catch (e) {
      console.error(e);
      alert("Failed to convert order.");
    } finally {
      setIsConverting(false);
    }
  };

  const handleChatRedirect = (userId) => {
    navigate(`/messages?chatId=chat_${userId}`);
  };

  const formatFulfillmentCharges = (val) => {
    setFulfillment(val);
    if (val === 'pickup') {
      setDeliveryCharges('0');
    } else {
      setDeliveryCharges('150');
    }
  };

  const getRequestDisplayData = (req) => {
    const dynamicOptions = req?.dynamicOptions && typeof req.dynamicOptions === 'object' ? req.dynamicOptions : {};

    const getValue = (keys, fallback = '') => {
      for (const key of keys) {
        const value = dynamicOptions[key];
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          return value;
        }
      }
      return fallback;
    };

    return {
      flavor: getValue(['Flavor', 'flavor'], req?.flavor || 'Not selected'),
      weight: getValue(['Pound/Weight', 'Weight', 'weight', 'Pound Weight'], req?.weight || '1 lb'),
      shape: getValue(['Shape', 'shape'], req?.shape || 'Not selected'),
      layers: getValue(['Number of Layers', 'Layers', 'layers'], req?.layers || 'Not selected'),
      frosting: getValue(['Cream/Frosting', 'Frosting', 'frosting'], req?.frosting || 'Not selected'),
      decoration: getValue(['Decoration', 'Theme', 'Colors', 'decoration'], req?.decoration || 'Not selected'),
      theme: getValue(['Theme', 'theme'], req?.theme || 'Not selected'),
      message: getValue(['Message on Cake', 'message'], req?.message || ''),
      servings: getValue(['Number of Servings', 'Servings', 'servings'], req?.servings || '6-8 People'),
      font: getValue(['Font style', 'Font', 'font'], req?.font || 'Script')
    };
  };

  const filteredOrders = orders.filter(order => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (order.id && order.id.toLowerCase().includes(term)) ||
      (order.userName && order.userName.toLowerCase().includes(term)) ||
      (order.userPhone && order.userPhone.toLowerCase().includes(term))
    );
  });

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '3rem' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>Custom Cake Orders</h1>
          <p style={{ color: 'var(--color-text-muted)', marginTop: '4px' }}>Review, chat, and convert custom cake requests into final bakery orders.</p>
          <div style={{ background: 'rgba(59, 130, 246, 0.1)', borderLeft: '4px solid #3b82f6', padding: '10px 15px', borderRadius: '6px', marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: '#1e3a8a', fontSize: '0.9rem', fontWeight: '500' }}>
            💬 Chat with the customer to finalize the total cost, delivery date, and other important details before confirming the order.
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '2rem', display: 'flex', gap: '1rem', background: 'rgba(255, 255, 255, 0.4)' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', background: 'white', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
          <Search size={18} style={{ color: 'var(--color-text-muted)', marginRight: '0.5rem' }} />
          <input 
            type="text" 
            placeholder="Search by Request ID, Customer Name, or Phone number..." 
            style={{ border: 'none', outline: 'none', width: '100%', fontFamily: 'Outfit' }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm.length > 0 && (
            <button 
              onClick={() => setSearchTerm('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0 0 0 8px' }}
              title="Clear search"
            >
              <X size={16} color="var(--color-text-muted)" />
            </button>
          )}
        </div>
      </div>
      
      <div className="glass" style={{ padding: '1rem', overflowX: 'auto', borderRadius: '12px' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
          </div>
        ) : (
          <table className="custom-table" style={{ minWidth: '1000px', width: '100%' }}>
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Customer Info</th>
                <th>Cake Specs</th>
                <th>Special Instructions</th>
                <th>Delivery Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((req, i) => {
                const statusInfo = CUSTOM_STATUS_MAP[req.status] || { label: req.status || 'Pending Review', color: '#555', bg: '#eee' };
                const reqDate = req.createdAt ? (req.createdAt.toDate ? req.createdAt.toDate().toLocaleDateString() : new Date(req.createdAt).toLocaleDateString()) : 'N/A';
                const deliveryDateValue = req.deliveryDate || req.deliveryDateTime || req.orderDate || 'Not set';
                const formattedDeliveryDate = typeof deliveryDateValue === 'string'
                  ? deliveryDateValue
                  : (deliveryDateValue?.toDate ? deliveryDateValue.toDate().toLocaleDateString() : new Date(deliveryDateValue).toLocaleDateString());
                const displayData = getRequestDisplayData(req);
                return (
                  <tr key={req.id || i}>
                    <td 
                      style={{ fontWeight: '600', color: 'var(--color-primary)', cursor: 'pointer' }}
                      onClick={() => handleOpenDetails(req)}
                    >
                      {req.id.slice(0, 8).toUpperCase()}
                      <div style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--color-text-muted)', marginTop: '2px' }}>{reqDate}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600' }}>{req.userName || 'Guest'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{req.userPhone || 'N/A'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '500' }}>{displayData.flavor} • {displayData.weight}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{displayData.layers} • {displayData.shape} • {displayData.decoration}</div>
                    </td>
                    <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={req.specialInstructions || 'None'}>
                      {req.specialInstructions || 'None'}
                    </td>
                    <td style={{ minWidth: '120px' }}>
                      <div style={{ fontWeight: '500' }}>{formattedDeliveryDate}</div>
                    </td>
                    <td>
                      <span style={{ 
                        padding: '4px 10px', 
                        borderRadius: '20px', 
                        background: statusInfo.bg, 
                        color: statusInfo.color,
                        fontSize: '0.8rem', 
                        fontWeight: 'bold',
                        display: 'inline-block'
                      }}>
                        {statusInfo.label}
                      </span>
                    </td>

                    <td>
                      <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button 
                          style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                          onClick={() => handleOpenDetails(req)}
                          title="View Specs & Media"
                        >
                          <Eye size={18}/>
                        </button>
                        <button 
                          style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                          onClick={() => handleChatRedirect(req.userId)}
                          title="Chat with Customer"
                        >
                          <MessageSquare size={18}/>
                        </button>
                        <select 
                          style={{ 
                            padding: '2px 6px', 
                            borderRadius: '4px', 
                            border: '1px solid var(--glass-border)',
                            fontSize: '0.8rem',
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                          value={req.status || 'pending_review'}
                          onChange={(e) => handleStatusChange(req.id, e.target.value)}
                        >
                          <option value="pending_review">Pending Review</option>
                          <option value="under_discussion">Under Discussion</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                    No custom orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* DETAIL VIEW MODAL */}
      {selectedReq && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: '20px'
        }} onClick={() => { if(!isConverting) setSelectedReq(null); }}>
          
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '2rem',
            width: '100%',
            maxWidth: '1000px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>
            
            <button 
              style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', border: 'none', background: 'none', cursor: 'pointer', color: '#64748b' }}
              onClick={() => setSelectedReq(null)}
              disabled={isConverting}
            >
              <X size={24} />
            </button>

            <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                🍰 Custom Request Details 
                <span style={{ fontSize: '1rem', color: '#64748b', fontWeight: 'normal' }}>#{selectedReq.id.slice(0, 8).toUpperCase()}</span>
              </h2>
              {selectedReq.createdAt && (
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={14} />
                  Placed: {selectedReq.createdAt.toDate ? selectedReq.createdAt.toDate().toLocaleDateString() : new Date(selectedReq.createdAt).toLocaleDateString()}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: showConvertForm ? '1fr' : '1fr 1fr', gap: '2rem' }}>
              
              {/* LEFT/MAIN BLOCK: SPECIFICATIONS */}
              {!showConvertForm && (
                <div>
                  {(() => {
                    const displayData = getRequestDisplayData(selectedReq);
                    return (
                      <>
                  <h3 style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--color-primary)' }}>Cake Specifications</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem 0.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
                    <div><strong>Customer Name:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{selectedReq.userName || 'Customer'}</div></div>
                    <div><strong>Phone:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{selectedReq.userPhone || 'N/A'}</div></div>
                    <div><strong>Cake Flavor:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.flavor}</div></div>
                    <div><strong>Cake Weight:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.weight}</div></div>
                    <div><strong>Frosting Type:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.frosting}</div></div>
                    <div><strong>Decoration Style:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.decoration}</div></div>
                    <div><strong>Shape:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.shape}</div></div>
                    <div><strong>Layers:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.layers}</div></div>
                    <div><strong>Delivery Date:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{selectedReq.deliveryDate || 'Not set'}</div></div>
                    <div><strong>Theme Color:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.theme}</div></div>
                    <div><strong>Servings:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.servings}</div></div>
                    <div><strong>Font style:</strong><div style={{ marginTop: '2px', color: '#334155' }}>{displayData.font}</div></div>
                    <div><strong>Message on Cake:</strong><div style={{ marginTop: '2px', color: '#334155', fontStyle: 'italic' }}>{displayData.message ? `"${displayData.message}"` : 'None'}</div></div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <strong>Special Instructions:</strong>
                    <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', marginTop: '6px', color: '#334155', minHeight: '60px' }}>
                      {selectedReq.specialInstructions || 'No special instructions provided.'}
                    </div>
                  </div>
                      </>
                    );
                  })()}

                  <h3 style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--color-primary)' }}>Cake Specifications</h3>


                </div>
              )}

              {/* RIGHT BLOCK: REFERENCE MEDIA OR CONVERSION FORM */}
              {showConvertForm ? (
                <div style={{ width: '100%' }}>
                  <h3 style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '1.25rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ShoppingBag size={18} /> Convert to Formal Bakery Order
                  </h3>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Final Cake Price (PKR)</label>
                      <input 
                        type="number" 
                        placeholder="Price" 
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                        value={finalPrice}
                        onChange={(e) => setFinalPrice(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Final Cake Weight</label>
                      <input 
                        type="text" 
                        placeholder="Weight e.g. 2 lb" 
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                        value={finalWeight}
                        onChange={(e) => setFinalWeight(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Fulfillment Option</label>
                      <select 
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none', background: 'white' }}
                        value={fulfillment}
                        onChange={(e) => formatFulfillmentCharges(e.target.value)}
                      >
                        <option value="delivery">Home Delivery</option>
                        <option value="pickup">Bakery Pickup</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Delivery Charges (PKR)</label>
                      <input 
                        type="number" 
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none', background: '#f1f5f9' }}
                        value={deliveryCharges}
                        disabled={fulfillment === 'pickup'}
                        onChange={(e) => setDeliveryCharges(e.target.value)}
                      />
                    </div>
                    {fulfillment === 'delivery' && (
                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Delivery Address</label>
                        <input 
                          type="text" 
                          placeholder="Fulfillment Delivery Address" 
                          style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                        />
                      </div>
                    )}
                    {fulfillment === 'delivery' && (
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Delivery City</label>
                        <input 
                          type="text" 
                          style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </div>
                    )}
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Delivery/Pickup Date</label>
                      <input 
                        type="date" 
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Time Slot</label>
                      <input 
                        type="text" 
                        placeholder="e.g. 12 PM - 3 PM"
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Payment Method</label>
                      <select 
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none', background: 'white' }}
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="cod">Cash on Delivery (COD)</option>
                        <option value="bank">Bank Transfer</option>
                        <option value="easypaisa">Easypaisa</option>
                        <option value="jazzcash">JazzCash</option>
                        <option value="card">Card Payment</option>
                      </select>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500', fontSize: '0.9rem' }}>Order / Customization Notes</label>
                      <textarea 
                        rows="3" 
                        placeholder="Important notes for baking team..." 
                        style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button 
                      className="btn" 
                      style={{ flex: 1, background: '#f1f5f9', border: 'none', cursor: 'pointer', color: '#475569' }}
                      onClick={() => setShowConvertForm(false)}
                      disabled={isConverting}
                    >
                      Back to Specs
                    </button>
                    <button 
                      className="btn btn-primary" 
                      style={{ flex: 2, background: '#10b981', display: 'flex', justifyContent: 'center', gap: '8px' }}
                      onClick={handleConvertOrder}
                      disabled={isConverting}
                    >
                      {isConverting ? <Loader2 className="animate-spin" size={18} /> : <><CheckCircle2 size={18} /> Confirm & Create Order</>}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <h3 style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--color-primary)' }}>Inspiration Media</h3>
                  
                  {/* Design Image Card */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <strong>Reference Design Image:</strong>
                    <div style={{ marginTop: '8px', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '6px', background: '#f8fafc', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '180px' }}>
                      {selectedReq.designImageUrl ? (
                        <img 
                          src={selectedReq.designImageUrl} 
                          alt="Design Reference" 
                          style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '8px', cursor: 'zoom-in', objectFit: 'contain' }}
                          onClick={() => window.open(selectedReq.designImageUrl, '_blank')}
                        />
                      ) : (
                        <div style={{ color: '#94a3b8', fontSize: '0.9rem', textAlign: 'center' }}>No reference image attached.</div>
                      )}
                    </div>
                  </div>

                  {/* Design Video Card */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <strong>Inspiration Video:</strong>
                    <div style={{ marginTop: '8px', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '6px', background: '#f8fafc', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '180px' }}>
                      {selectedReq.inspirationVideoUrl ? (
                        <video 
                          src={selectedReq.inspirationVideoUrl} 
                          controls 
                          style={{ width: '100%', maxHeight: '200px', borderRadius: '8px', background: '#0f172a' }}
                        />
                      ) : (
                        <div style={{ color: '#94a3b8', fontSize: '0.9rem', textAlign: 'center' }}>No inspiration video attached.</div>
                      )}
                    </div>
                  </div>

                  {/* CONVERT BUTTON PANEL */}
                  {selectedReq.status !== 'confirmed' && selectedReq.status !== 'cancelled' ? (
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                      <button 
                        className="btn btn-secondary"
                        style={{ padding: '12px 20px', fontWeight: 'bold' }}
                        onClick={() => setSelectedReq(null)}
                      >
                        Cancel
                      </button>
                      <button 
                        className="btn"
                        style={{ flex: 1, background: '#10b981', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '12px', fontWeight: 'bold' }}
                        onClick={() => setShowConvertForm(true)}
                      >
                        Confirm & Convert to Formal Order <ArrowRight size={18} />
                      </button>
                    </div>
                  ) : selectedReq.status === 'confirmed' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                      <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '12px', borderRadius: '8px', textAlign: 'center', fontWeight: 'bold', fontSize: '0.95rem' }}>
                        ✓ Converted to Order #{selectedReq.convertedOrderId?.slice(0, 8).toUpperCase()}
                      </div>
                      <button 
                        className="btn btn-secondary"
                        style={{ padding: '12px 20px', fontWeight: 'bold' }}
                        onClick={() => setSelectedReq(null)}
                      >
                        Close Details
                      </button>
                    </div>
                  ) : (
                    <div style={{ marginTop: '1rem' }}>
                      <button 
                        className="btn btn-secondary"
                        style={{ width: '100%', padding: '12px 20px', fontWeight: 'bold' }}
                        onClick={() => setSelectedReq(null)}
                      >
                        Close Details
                      </button>
                    </div>
                  )}
                </div>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default CustomOrders;
