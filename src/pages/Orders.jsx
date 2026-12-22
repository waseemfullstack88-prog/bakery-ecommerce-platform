import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, getDocs, doc, updateDoc, deleteDoc, orderBy, query, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Search, Filter, Printer, Download, Eye, Edit, Trash, Loader2, X, ShoppingBag, Calendar, MapPin, User } from 'lucide-react';

const fetchOrders = async () => {
  const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  const querySnapshot = await getDocs(ordersQuery);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

const PAYMENT_METHODS_MAP = {
  cod: 'Cash on Delivery 💵',
  easypaisa: 'Easypaisa 📱',
  jazzcash: 'JazzCash 📲',
  nayapay: 'NayaPay 💳',
  bank: 'Bank Transfer 🏦',
  card: 'Credit/Debit Card 💳'
};

const isCake = (category) => {
  return category && 
         category.toLowerCase().includes('cake') && 
         !category.toLowerCase().includes('cupcake') && 
         !category.toLowerCase().includes('cup');
};

const getMultiplier = (size) => {
  if (!size) return 1;
  const num = parseFloat(size);
  return isNaN(num) ? 1 : num;
};

const Orders = () => {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All Statuses');

  useEffect(() => {
    const term = searchParams.get('search');
    if (term !== null) {
      setSearchTerm(term);
    }
  }, [searchParams]);
  
  // Modal states
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [advancePaid, setAdvancePaid] = useState(0);
  const [orderStatus, setOrderStatus] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const queryClient = useQueryClient();

  const { data: orders = [], isLoading, isError } = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders
  });

  const createStatusNotification = async (userId, orderId, status) => {
    if (!userId || userId === 'guest') return;
    const shortId = orderId ? `#${orderId.slice(0, 8).toUpperCase()}` : '';
    let title = 'Order Status Update 📦';
    let body = `The status of your order ${shortId} has changed to ${status}.`;

    switch (status) {
      case 'confirmed':
        title = 'Order Confirmed! 👨‍🍳';
        body = `Your order ${shortId} has been confirmed and is being prepared.`;
        break;
      case 'baking':
        title = 'Order is Baking! 🥣';
        body = `Our bakers are now preparing your order ${shortId}.`;
        break;
      case 'decorating':
        title = 'Order is Decorating! 🎨';
        body = `Your order ${shortId} is being beautifully decorated.`;
        break;
      case 'out_for_delivery':
        title = 'Order Out for Delivery! 🚚';
        body = `Your order ${shortId} is on its way to you.`;
        break;
      case 'delivered':
        title = 'Order Delivered! 🎉';
        body = `Your order ${shortId} has been successfully delivered. Enjoy!`;
        break;
      case 'rejected':
        title = 'Order Rejected ❌';
        body = `Your order ${shortId} was rejected by the bakery.`;
        break;
      case 'cancelled':
        title = 'Order Cancelled ❌';
        body = `Your order ${shortId} has been cancelled.`;
        break;
      case 'pending':
        title = 'Order Pending ⏳';
        body = `Your order ${shortId} is pending review/payment.`;
        break;
    }

    try {
      await addDoc(collection(db, 'notifications'), {
        userId,
        title,
        body,
        type: 'order',
        orderId,
        isRead: false,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error creating status notification:', error);
    }
  };

  const mutation = useMutation({
    mutationFn: async ({ order, status }) => {
      const orderRef = doc(db, 'orders', order.id);
      await updateDoc(orderRef, { status, updatedAt: new Date() });
      if (order.status !== status) {
        await createStatusNotification(order.userId, order.id, status);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    }
  });

  const handleStatusChange = (order, newStatus) => {
    mutation.mutate({ order, status: newStatus });
  };

  const deleteMutation = useMutation({
    mutationFn: async (orderId) => {
      await deleteDoc(doc(db, 'orders', orderId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    }
  });

  const handleDeleteOrder = (order) => {
    if (window.confirm('Are you sure you want to completely delete this order? This action cannot be undone.')) {
      deleteMutation.mutate(order.id);
    }
  };

  const handleApproveOrder = async (order) => {
    try {
      await mutation.mutateAsync({ order, status: 'confirmed' });
    } catch (error) {
      console.error("Error approving order:", error);
      alert("Failed to approve order");
    }
  };

  const handleRejectOrder = async (order) => {
    try {
      await mutation.mutateAsync({ order, status: 'rejected' });
    } catch (error) {
      console.error("Error rejecting order:", error);
      alert("Failed to reject order");
    }
  };

  const openModal = (order) => {
    setSelectedOrder(order);
    setAdvancePaid(order.advancePaid || 0);
    setOrderStatus(order.status || 'placed');
  };

  const handleSaveDetails = async () => {
    if (!selectedOrder) return;
    setIsSaving(true);
    try {
      const orderRef = doc(db, 'orders', selectedOrder.id);
      await updateDoc(orderRef, {
        status: orderStatus,
        advancePaid: parseFloat(advancePaid) || 0,
        updatedAt: new Date()
      });
      if (selectedOrder.status !== orderStatus) {
        await createStatusNotification(selectedOrder.userId, selectedOrder.id, orderStatus);
      }
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setSelectedOrder(null);
    } catch (error) {
      console.error("Error saving order details:", error);
      alert("Failed to save order details");
    } finally {
      setIsSaving(false);
    }
  };

  const pendingApprovalOrders = orders.filter(order => order.status === 'waiting_for_approval');

  const filteredOrders = orders.filter(order => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = (order.id && order.id.toLowerCase().includes(term)) ||
      (order.userName && order.userName.toLowerCase().includes(term)) ||
      (order.userPhone && order.userPhone.toLowerCase().includes(term)) ||
      (order.shippingAddress?.phone && order.shippingAddress.phone.toLowerCase().includes(term));
      
    const matchesStatus = statusFilter === 'All Statuses' ||
      order.status === statusFilter ||
      (statusFilter === 'placed' && order.status === 'pending') ||
      (statusFilter === 'pending' && order.status === 'placed');
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="orders-page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>Order Management</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Track and update customer orders.</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '2rem', display: 'flex', gap: '1rem', background: 'rgba(255, 255, 255, 0.4)' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', background: 'white', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
          <Search size={18} style={{ color: 'var(--color-text-muted)', marginRight: '0.5rem' }} />
          <input 
            type="text" 
            placeholder="Search by Order ID, Customer Name, or Phone number..." 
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
        <div style={{ display: 'flex', alignItems: 'center', background: 'white', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
          <Filter size={18} style={{ color: 'var(--color-text-muted)', marginRight: '0.5rem' }} />
          <select 
            style={{ border: 'none', outline: 'none', fontFamily: 'Outfit', background: 'none', cursor: 'pointer' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All Statuses">All Statuses</option>
            <option value="waiting_for_approval">Waiting for Approval</option>
            <option value="placed">Order Placed</option>
            <option value="confirmed">Confirmed</option>
            <option value="baking">Baking</option>
            <option value="decorating">Decorating</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Same-Day Pending Approvals Section */}
      {pendingApprovalOrders.length > 0 && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.06)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem',
          boxShadow: '0 4px 20px rgba(239, 68, 68, 0.05)'
        }}>
          <h2 style={{ fontSize: '1.15rem', color: '#dc2626', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 1.25rem 0', fontWeight: '700' }}>
            🚨 Same-Day Delivery Orders Pending Approval ({pendingApprovalOrders.length})
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {pendingApprovalOrders.map(order => {
              const itemsList = order.products || order.items || [];
              const productsText = itemsList.map(item => {
                const sizeStr = item.customization?.size ? ` (${item.customization.size})` : '';
                return `${item.productName || item.name}${sizeStr} (x${item.quantity || 1})`;
              }).join(', ') || 'No Items';
              
              return (
                <div key={order.id} className="glass" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '8px', border: '1px solid rgba(255,255,255,0.7)', background: 'white', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed #e2e8f0', paddingBottom: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: '700', color: 'var(--color-primary)' }}>#{order.id.slice(0, 8).toUpperCase()}</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: '600', color: '#64748b', background: '#e2e8f0', padding: '2px 8px', borderRadius: '4px' }}>
                      {PAYMENT_METHODS_MAP[order.paymentMethod] || order.paymentMethod || 'COD'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.875rem' }}>
                    <strong>Customer:</strong> {order.userName || 'Guest'}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#475569' }}>
                    <strong>Phone:</strong> {order.userPhone || order.shippingAddress?.phone || 'N/A'}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#475569' }}>
                    <strong>Fulfillment:</strong> {order.fulfillmentType === 'pickup' ? '🏪 Bakery Pickup' : '🚚 Home Delivery'}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#475569' }}>
                    <strong>Products:</strong> {productsText}
                  </div>
                  {order.fulfillmentType !== 'pickup' && order.deliveryFee > 0 && (
                    <div style={{ fontSize: '0.875rem', color: '#475569' }}>
                      <strong>Delivery Charge:</strong> PKR {Math.round(order.deliveryFee).toLocaleString()}
                    </div>
                  )}
                  <div style={{ fontSize: '0.875rem', color: '#dc2626', fontWeight: '600' }}>
                    <strong>{order.fulfillmentType === 'pickup' ? 'Pickup' : 'Delivery'} (Same-Day):</strong> {order.deliveryDate} ({order.deliveryTime})
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: '700', marginTop: '6px' }}>
                    Total: PKR {Math.round(order.totalAmount || 0).toLocaleString()}
                  </div>
                  
                  {/* Approval Actions */}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button 
                      style={{
                        flex: 1,
                        background: '#22c55e',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '10px',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        transition: 'opacity 0.2s',
                        boxShadow: '0 2px 4px rgba(34, 197, 94, 0.2)'
                      }}
                      onClick={() => handleApproveOrder(order)}
                    >
                      Approve ✅
                    </button>
                    <button 
                      style={{
                        flex: 1,
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '10px',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        transition: 'opacity 0.2s',
                        boxShadow: '0 2px 4px rgba(239, 68, 68, 0.2)'
                      }}
                      onClick={() => handleRejectOrder(order)}
                    >
                      Reject ❌
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="glass" style={{ padding: '1rem', overflowX: 'auto' }}>
        {isLoading ? (
           <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
             <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
           </div>
        ) : isError ? (
           <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
             Failed to load orders from database.
           </div>
        ) : (
          <table className="custom-table" style={{ minWidth: '1200px' }}>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer Info</th>
                <th>Product Details</th>
                <th>Delivery Date & Time</th>
                <th>Fulfillment & Address</th>
                <th>Payment Status</th>
                <th>Order Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order, index) => {
                const total = order.totalAmount || 0;
                const advance = order.advancePaid || 0;
                const remaining = total - advance;
                const itemsList = order.products || order.items || [];
                const productsText = itemsList.map(item => {
                  const sizeStr = item.customization?.size ? ` (${item.customization.size})` : '';
                  return `${item.productName || item.name}${sizeStr} (x${item.quantity || 1})`;
                }).join(', ') || 'No Items';
                
                return (
                  <tr key={order.id || index}>
                    <td 
                      style={{ fontWeight: '600', color: 'var(--color-primary)', cursor: 'pointer' }}
                      onClick={() => openModal(order)}
                    >
                      {order.id.slice(0, 8).toUpperCase()}
                      {order.createdAt && (
                        <div style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                          Placed: {order.createdAt.toDate ? order.createdAt.toDate().toLocaleDateString() : new Date(order.createdAt).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: '600' }}>{order.userName || 'Guest'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {order.userPhone || order.shippingAddress?.phone || 'N/A'}
                      </div>
                    </td>
                    <td style={{ maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={productsText}>
                      {productsText}
                    </td>
                    <td>
                      <div style={{ fontWeight: '500' }}>{order.deliveryDate || 'N/A'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{order.deliveryTime || 'N/A'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {order.fulfillmentType === 'pickup' ? '🏪 Pickup' : '🚚 Delivery'}
                      </div>
                      {order.fulfillmentType !== 'pickup' ? (
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', maxWidth: '220px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={`${order.deliveryAddress || 'N/A'}, ${order.deliveryCity || ''}`}>
                          {order.deliveryAddress || 'N/A'}
                          {order.deliveryCity && `, ${order.deliveryCity}`}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                          N/A (Bakery Pickup)
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '2px' }}>
                        {PAYMENT_METHODS_MAP[order.paymentMethod] || order.paymentMethod || 'COD'}
                      </div>
                      <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>
                        Remaining: <span style={{ color: remaining <= 0 ? 'var(--color-success)' : 'inherit' }}>PKR {Math.round(remaining).toLocaleString()}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                        Total: PKR {Math.round(total).toLocaleString()} (Adv: PKR {Math.round(advance).toLocaleString()})
                      </div>
                      {order.fulfillmentType !== 'pickup' && order.deliveryFee > 0 && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                          Delivery Fee: PKR {Math.round(order.deliveryFee).toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td>
                      <select 
                        style={{ 
                          padding: '0.3rem 0.5rem', 
                          borderRadius: 'var(--radius-sm)', 
                          border: '1px solid var(--glass-border)',
                          background: 'rgba(255,255,255,0.7)',
                          outline: 'none',
                          fontFamily: 'Outfit',
                          fontSize: '0.85rem',
                          cursor: 'pointer'
                        }}
                        value={order.status || 'placed'}
                        onChange={(e) => handleStatusChange(order, e.target.value)}
                      >
                        <option value="placed">Order Placed</option>
                        <option value="waiting_for_approval">Waiting for Approval</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="baking">Baking</option>
                        <option value="decorating">Decorating</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="rejected">Rejected</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <div 
                          style={{ color: 'var(--color-primary)', cursor: 'pointer', padding: '4px' }}
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); openModal(order); }}
                          title="View Details"
                        >
                          <Eye size={18}/>
                        </div>
                        <div 
                          style={{ color: 'var(--color-text-muted)', cursor: 'pointer', padding: '4px' }}
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); openModal(order); }}
                          title="Edit Order"
                        >
                          <Edit size={18}/>
                        </div>
                        <div 
                          style={{ color: '#ef4444', cursor: 'pointer', padding: '4px', opacity: deleteMutation.isPending ? 0.5 : 1 }}
                          onClick={(e) => { 
                            e.preventDefault(); 
                            e.stopPropagation(); 
                            if(!deleteMutation.isPending) handleDeleteOrder(order); 
                          }}
                          title="Delete Order"
                        >
                          <Trash size={18}/>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                    No orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Details Pop-up Modal */}
      {selectedOrder && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: '20px'
        }} onClick={() => setSelectedOrder(null)}>
          
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '2rem',
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            fontFamily: 'Outfit',
            position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>
            
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', margin: 0, fontWeight: '700' }}>Order Details</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: '600' }}>#{selectedOrder.id.toUpperCase()}</span>
                  {selectedOrder.createdAt && (
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', borderLeft: '1px solid #cbd5e1', paddingLeft: '8px' }}>
                      Placed: {selectedOrder.createdAt.toDate ? selectedOrder.createdAt.toDate().toLocaleDateString() : new Date(selectedOrder.createdAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <button 
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '4px' }}
                onClick={() => setSelectedOrder(null)}
              >
                <X size={24} />
              </button>
            </div>

            {/* Content Body Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Customer and Delivery Info Section */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', fontSize: '0.9rem', color: '#475569', marginBottom: '8px' }}>
                    <User size={16} /> Customer Information
                  </div>
                  <div style={{ fontWeight: '600' }}>{selectedOrder.userName || 'Guest'}</div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '2px' }}>Phone: {selectedOrder.userPhone || selectedOrder.shippingAddress?.phone || 'N/A'}</div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Email: {selectedOrder.userEmail || 'N/A'}</div>
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', fontSize: '0.9rem', color: '#475569', marginBottom: '8px' }}>
                    <MapPin size={16} /> Fulfillment Details
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--color-primary)' }}>
                    Type: {selectedOrder.fulfillmentType === 'pickup' ? '🏪 Bakery Pickup' : '🚚 Home Delivery'}
                  </div>
                  {selectedOrder.fulfillmentType !== 'pickup' ? (
                    <>
                      <div style={{ fontSize: '0.85rem', fontWeight: '500', marginTop: '4px' }}>Address: {selectedOrder.deliveryAddress || 'N/A'}</div>
                      <div style={{ fontSize: '0.85rem', color: '#64748b' }}>City: {selectedOrder.deliveryCity || 'N/A'}</div>
                    </>
                  ) : (
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>Address: Collect from bakery</div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: '#64748b', marginTop: '6px' }}>
                    <Calendar size={14} /> {selectedOrder.deliveryDate || 'N/A'} ({selectedOrder.deliveryTime || 'N/A'})
                  </div>
                </div>
              </div>

              {/* Special Note */}
              {selectedOrder.specialInstructions && (
                <div style={{ borderLeft: '3px solid var(--color-primary)', paddingLeft: '10px', fontSize: '0.85rem', fontStyle: 'italic', color: '#475569' }}>
                  <strong>Note from customer:</strong> "{selectedOrder.specialInstructions}"
                </div>
              )}

              {/* Ordered Products list */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', fontSize: '0.95rem', marginBottom: '10px', color: '#1e293b' }}>
                  <ShoppingBag size={18} /> Items Ordered
                </div>
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                  {(selectedOrder.products || selectedOrder.items || []).map((item, idx) => {
                    const isCakeProduct = isCake(item.productCategory || item.category || '');
                    const size = item.customization?.size || '1lb';
                    const multiplier = item.sizeMultiplier || getMultiplier(size);
                    const unitPrice = item.productPrice || item.price || 0;
                    
                    const basePrice = unitPrice * multiplier;
                    const discountedPrice = basePrice * (1 - (item.discount || 0) / 100);
                    const itemTotal = discountedPrice * (item.quantity || 1);

                    return (
                      <div key={idx} style={{ 
                        padding: '1rem', 
                        borderBottom: idx === (selectedOrder.products || selectedOrder.items || []).length - 1 ? 'none' : '1px solid #e2e8f0',
                        background: idx % 2 === 0 ? 'rgba(255,255,255,0.8)' : '#f8fafc'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600' }}>
                          <span>{item.productName || item.name} <span style={{ color: 'var(--color-primary)' }}>x{item.quantity || 1}</span></span>
                          <span>PKR {Math.round(itemTotal).toLocaleString()}</span>
                        </div>
                        
                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px', marginBottom: '8px' }}>
                          {isCakeProduct ? (
                            <span>Weight: {size} | Unit Price: PKR {unitPrice.toLocaleString()} per lb</span>
                          ) : (
                            <span>Size/Pack: {size} | Unit Price: PKR {unitPrice.toLocaleString()} per item</span>
                          )}
                          {item.discount > 0 && ` | Discount: ${item.discount}%`}
                        </div>
                      
                      {/* Customization Details (Message on Cake etc.) */}
                      {item.customization && (
                        <div style={{ marginTop: '8px', padding: '8px 12px', background: 'rgba(135,206,235,0.08)', borderRadius: '8px', fontSize: '0.8rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div>🎨 Customization Details:</div>
                          {item.customization.size && <div>• <strong>Size:</strong> {item.customization.size}</div>}
                          {item.customization.flavor && <div>• <strong>Flavor:</strong> {item.customization.flavor}</div>}
                          {item.customization.themeColor && <div>• <strong>Theme Color:</strong> {item.customization.themeColor}</div>}
                          {item.customization.message && (
                            <div style={{ background: '#fef08a', padding: '4px 8px', borderRadius: '4px', margin: '4px 0', color: '#854d0e', fontWeight: '600' }}>
                              ✍️ Message on Cake: "{item.customization.message}"
                            </div>
                          )}
                          {item.customization.specialInstructions && <div>• <strong>Custom request:</strong> {item.customization.specialInstructions}</div>}
                          {item.customization.designImageUrl && (
                            <div style={{ marginTop: '4px' }}>
                              • <strong>Reference Image:</strong>{' '}
                              <a href={item.customization.designImageUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>
                                View Attached Design 📷
                              </a>
                              <div style={{ marginTop: '4px' }}>
                                <img 
                                  src={item.customization.designImageUrl} 
                                  alt="Custom design" 
                                  style={{ maxWidth: '100px', maxHeight: '100px', borderRadius: '6px', border: '1px solid #cbd5e1', cursor: 'zoom-in' }}
                                  onClick={() => window.open(item.customization.designImageUrl, '_blank')}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              </div>

              {/* Payment & Status Settings Section */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                {/* Left side: Order Status select */}
                <div>
                  <label style={{ display: 'block', fontWeight: '600', fontSize: '0.85rem', color: '#475569', marginBottom: '8px' }}>
                    Order Status
                  </label>
                  <select 
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      outline: 'none',
                      fontFamily: 'Outfit',
                      fontSize: '0.9rem',
                      cursor: 'pointer'
                    }}
                    value={orderStatus}
                    onChange={(e) => setOrderStatus(e.target.value)}
                  >
                    <option value="placed">Order Placed</option>
                    <option value="waiting_for_approval">Waiting for Approval</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="baking">Baking</option>
                    <option value="decorating">Decorating</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                {/* Right side: Payment summary and editable Advance Paid */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span>Payment Method:</span>
                    <strong>{PAYMENT_METHODS_MAP[selectedOrder.paymentMethod] || selectedOrder.paymentMethod || 'COD'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span>Total Bill:</span>
                    <strong>PKR {Math.round(selectedOrder.totalAmount || 0).toLocaleString()}</strong>
                  </div>
                  {selectedOrder.fulfillmentType !== 'pickup' && selectedOrder.deliveryFee > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginTop: '4px' }}>
                      <span>Delivery Charges:</span>
                      <strong>PKR {Math.round(selectedOrder.deliveryFee).toLocaleString()}</strong>
                    </div>
                  )}
                  
                  {/* Editable Advance Payment Input */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                    <label style={{ fontSize: '0.9rem', color: '#475569' }}>Advance Paid (PKR):</label>
                    <input 
                      type="number"
                      style={{
                        width: '120px',
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        textAlign: 'right',
                        fontWeight: '600',
                        fontSize: '0.9rem',
                        outline: 'none',
                        fontFamily: 'Outfit'
                      }}
                      value={advancePaid}
                      onChange={(e) => setAdvancePaid(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #cbd5e1', paddingTop: '8px', marginTop: '4px', fontSize: '1rem', fontWeight: '700' }}>
                    <span>Remaining Balance:</span>
                    <span style={{ color: (selectedOrder.totalAmount - (parseFloat(advancePaid) || 0)) <= 0 ? 'var(--color-success)' : 'inherit' }}>
                      PKR {Math.round(selectedOrder.totalAmount - (parseFloat(advancePaid) || 0)).toLocaleString()}
                    </span>
                  </div>
                </div>

              </div>

              {/* Actions Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', borderTop: '1px solid #f1f5f9', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  style={{ padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Outfit' }}
                  onClick={() => setSelectedOrder(null)}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  style={{ padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={handleSaveDetails}
                  disabled={isSaving}
                >
                  {isSaving ? <Loader2 className="animate-spin" size={16} /> : 'Save Details'}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
