import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { UserPlus, MoreVertical, Loader2 } from 'lucide-react';

const fetchUsersAndOrderCounts = async () => {
  const usersSnapshot = await getDocs(collection(db, 'users'));
  const ordersSnapshot = await getDocs(collection(db, 'orders'));

  const users = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  const orders = ordersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  const orderCounts = {};
  orders.forEach(order => {
    if (order.userId && order.userId !== 'guest') {
      orderCounts[order.userId] = (orderCounts[order.userId] || 0) + 1;
    }
  });

  return users.map(user => ({
    ...user,
    totalOrders: orderCounts[user.id] || 0
  }));
};

const Users = () => {
  const { data: users = [], isLoading, isError } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsersAndOrderCounts
  });

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>Customer Management</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Manage registered users and view order histories.</p>
        </div>
        <button className="btn btn-primary">
          <UserPlus size={18} /> Add Customer
        </button>
      </div>

      <div className="glass" style={{ padding: '1rem', overflowX: 'auto' }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
          </div>
        ) : isError ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
            Failed to load users from database.
          </div>
        ) : (
          <table className="custom-table" style={{ minWidth: '800px' }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Total Orders</th>
                <th>Joined Date</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, i) => (
                <tr key={user.id || i}>
                  <td>{user.id.slice(0, 8)}</td>
                  <td style={{ fontWeight: '600' }}>{user.name || user.displayName || 'N/A'}</td>
                  <td>{user.email}</td>
                  <td>{user.phone || 'N/A'}</td>
                  <td>{user.role || 'customer'}</td>
                  <td>
                    <span style={{ 
                      background: 'rgba(59, 130, 246, 0.15)', 
                      color: '#1d4ed8', 
                      padding: '4px 10px', 
                      borderRadius: '12px', 
                      fontWeight: 'bold', 
                      fontSize: '0.85rem' 
                    }}>
                      {user.totalOrders} {user.totalOrders === 1 ? 'Order' : 'Orders'}
                    </span>
                  </td>
                  <td>{user.createdAt?.toDate ? user.createdAt.toDate().toLocaleDateString() : 'N/A'}</td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Users;
