import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Search as SearchIcon, Package, ShoppingBag, User, Loader2 } from 'lucide-react';

const fetchAllData = async () => {
  const [ordersSnap, productsSnap, usersSnap] = await Promise.all([
    getDocs(collection(db, 'orders')),
    getDocs(collection(db, 'products')),
    getDocs(collection(db, 'users'))
  ]);

  return {
    orders: ordersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
    products: productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
    users: usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  };
};

const Search = () => {
  const [searchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['global_search'],
    queryFn: fetchAllData
  });

  const [results, setResults] = useState({ orders: [], products: [], users: [] });

  useEffect(() => {
    if (data && queryParam) {
      const q = queryParam.toLowerCase().trim();
      
      const matchedOrders = data.orders.filter(o => 
        o.id.toLowerCase().includes(q) || 
        (o.userName && o.userName.toLowerCase().includes(q)) ||
        (o.userPhone && o.userPhone.includes(q)) ||
        (o.shippingAddress?.phone && o.shippingAddress.phone.includes(q))
      );
      
      const matchedProducts = data.products.filter(p => 
        (p.name && p.name.toLowerCase().includes(q)) || 
        (p.category && p.category.toLowerCase().includes(q))
      );

      const matchedUsers = data.users.filter(u => 
        (u.name && u.name.toLowerCase().includes(q)) || 
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.includes(q))
      );

      setResults({ orders: matchedOrders, products: matchedProducts, users: matchedUsers });
    } else {
      setResults({ orders: [], products: [], users: [] });
    }
  }, [data, queryParam]);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
        <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
      </div>
    );
  }

  const totalResults = results.orders.length + results.products.length + results.users.length;

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '3rem' }}>
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>Search Results</h1>
        <p style={{ color: 'var(--color-text-muted)' }}>
          {totalResults} results found for "<strong style={{color: 'var(--color-primary)'}}>{queryParam}</strong>"
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Orders */}
        {results.orders.length > 0 && (
          <div className="glass" style={{ padding: '1.5rem', borderRadius: '12px' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingBag size={20} color="var(--color-primary)" /> Orders ({results.orders.length})
            </h2>
            <div style={{ display: 'grid', gap: '10px' }}>
              {results.orders.slice(0, 10).map(order => (
                <div key={order.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.5)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate(`/orders?search=${order.id}`)}>
                  <div>
                    <strong>#{order.id.slice(0,8).toUpperCase()}</strong> - {order.userName || 'Guest'}
                  </div>
                  <span className="badge badge-primary">{order.status}</span>
                </div>
              ))}
              {results.orders.length > 10 && <div style={{textAlign: 'center', fontSize: '0.8rem', color: '#64748b'}}>...and {results.orders.length - 10} more. Go to Orders page.</div>}
            </div>
          </div>
        )}

        {/* Products */}
        {results.products.length > 0 && (
          <div className="glass" style={{ padding: '1.5rem', borderRadius: '12px' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Package size={20} color="var(--color-primary)" /> Products ({results.products.length})
            </h2>
            <div style={{ display: 'grid', gap: '10px' }}>
              {results.products.slice(0, 10).map(product => (
                <div key={product.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.5)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate(`/products?search=${encodeURIComponent(product.name)}`)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {product.image && <img src={product.image} style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }} />}
                    <strong>{product.name}</strong>
                  </div>
                  <span style={{ color: 'var(--color-text-muted)' }}>{product.category}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Users */}
        {results.users.length > 0 && (
          <div className="glass" style={{ padding: '1.5rem', borderRadius: '12px' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <User size={20} color="var(--color-primary)" /> Users ({results.users.length})
            </h2>
            <div style={{ display: 'grid', gap: '10px' }}>
              {results.users.slice(0, 10).map(user => (
                <div key={user.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.5)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate(`/users?search=${encodeURIComponent(user.name || user.email || '')}`)}>
                  <div>
                    <strong>{user.name || 'No Name'}</strong> - {user.phone || 'No Phone'}
                  </div>
                  <span style={{ color: 'var(--color-text-muted)' }}>{user.email || 'No Email'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {totalResults === 0 && queryParam && (
          <div className="glass" style={{ padding: '3rem', textAlign: 'center', borderRadius: '12px' }}>
            <SearchIcon size={40} color="var(--color-text-muted)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ margin: 0, color: 'var(--color-text-main)' }}>No results found</h3>
            <p style={{ color: 'var(--color-text-muted)' }}>Try searching for a different term.</p>
          </div>
        )}

      </div>
    </div>
  );
};

export default Search;
