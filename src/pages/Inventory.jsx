import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { AlertTriangle, Loader2, Plus, Trash2, Edit, X, Search } from 'lucide-react';

const fetchInventory = async () => {
  const querySnapshot = await getDocs(collection(db, 'inventory'));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const getStatus = (qty, thres) => {
  const qVal = parseFloat(qty.replace(/[^0-9.]/g, '')) || 0;
  const tVal = parseFloat(thres.replace(/[^0-9.]/g, '')) || 0;
  return qVal >= tVal ? 'Optimal' : 'Low Stock';
};

const changeQuantity = (qtyStr, delta) => {
  const cleanStr = qtyStr?.toString() || '';
  const num = parseFloat(cleanStr) || 0;
  const unit = cleanStr.replace(/[0-9.]/g, '').trim();
  const nextNum = Math.max(0, num + delta);
  return unit ? `${nextNum} ${unit}` : `${nextNum}`;
};

const Inventory = () => {
  const [searchTerm, setSearchTerm] = useState('');

  // Add Item Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newItem, setNewItem] = useState({ item: '', quantity: '', threshold: '' });

  // Edit Item Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const queryClient = useQueryClient();

  const { data: inventory = [], isLoading, isError } = useQuery({
    queryKey: ['inventory'],
    queryFn: fetchInventory
  });

  const addMutation = useMutation({
    mutationFn: async (itemData) => {
      const finalData = {
        ...itemData,
        status: getStatus(itemData.quantity, itemData.threshold),
        updatedAt: new Date()
      };
      const docRef = await addDoc(collection(db, 'inventory'), finalData);
      return { id: docRef.id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setIsAddModalOpen(false);
      setNewItem({ item: '', quantity: '', threshold: '' });
    }
  });

  const editMutation = useMutation({
    mutationFn: async (itemData) => {
      const { id, ...data } = itemData;
      const finalData = {
        ...data,
        status: getStatus(data.quantity, data.threshold),
        updatedAt: new Date()
      };
      await updateDoc(doc(db, 'inventory', id), finalData);
      return { id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setIsEditModalOpen(false);
      setEditingItem(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await deleteDoc(doc(db, 'inventory', id));
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    }
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newItem.item || !newItem.quantity || !newItem.threshold) return;
    addMutation.mutate(newItem);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingItem.item || !editingItem.quantity || !editingItem.threshold) return;
    editMutation.mutate(editingItem);
  };

  const handleDelete = (item) => {
    if (window.confirm(`Are you sure you want to delete "${item.item}" from inventory?`)) {
      deleteMutation.mutate(item.id);
    }
  };

  const filteredInventory = inventory.filter(item => 
    item.item?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // check low stock count
  const lowStockCount = inventory.filter(i => {
    const qVal = parseFloat(i.quantity?.toString().replace(/[^0-9.]/g, '')) || 0;
    const tVal = parseFloat(i.threshold?.toString().replace(/[^0-9.]/g, '')) || 0;
    return qVal < tVal;
  }).length;

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>Inventory Tracking</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Monitor raw materials and ingredient levels.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          <Plus size={18} /> Add Ingredient
        </button>
      </div>

      {/* Controls / Search Bar */}
      <div className="glass-panel controls-bar" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '2rem', display: 'flex', gap: '1rem', background: 'rgba(255, 255, 255, 0.4)' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', background: 'white', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
          <Search size={18} style={{ color: 'var(--color-text-muted)', marginRight: '0.5rem' }} />
          <input 
            type="text" 
            placeholder="Search ingredients..." 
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

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
        </div>
      ) : isError ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
          Failed to load inventory from database.
        </div>
      ) : (
        <>
          {/* Low Stock Alerts */}
          {lowStockCount > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              {inventory.filter(i => {
                const qVal = parseFloat(i.quantity?.toString().replace(/[^0-9.]/g, '')) || 0;
                const tVal = parseFloat(i.threshold?.toString().replace(/[^0-9.]/g, '')) || 0;
                return qVal < tVal;
              }).map((item, idx) => (
                <div key={idx} className="glass" style={{ padding: '1rem', borderLeft: '4px solid #ef4444', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <AlertTriangle color="#ef4444" size={24} />
                  <div>
                    <div style={{ fontWeight: '600' }}>{item.item} is Low!</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Current: {item.quantity} (Threshold: {item.threshold})</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="glass" style={{ padding: '1rem', overflowX: 'auto' }}>
            <table className="custom-table" style={{ minWidth: '800px' }}>
              <thead>
                <tr>
                  <th>Ingredient</th>
                  <th>Current Quantity</th>
                  <th>Low Stock Threshold</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.map((inv, i) => {
                  const qVal = parseFloat(inv.quantity?.toString().replace(/[^0-9.]/g, '')) || 0;
                  const tVal = parseFloat(inv.threshold?.toString().replace(/[^0-9.]/g, '')) || 0;
                  const isOptimal = qVal >= tVal;
                  
                  return (
                    <tr key={inv.id || i}>
                      <td style={{ fontWeight: '500' }}>{inv.item}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button 
                            onClick={() => {
                              const nextQty = changeQuantity(inv.quantity, -1);
                              editMutation.mutate({ ...inv, quantity: nextQty });
                            }}
                            disabled={editMutation.isPending}
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              border: '1px solid #cbd5e1',
                              background: '#f8fafc',
                              cursor: 'pointer',
                              fontSize: '1rem',
                              fontWeight: 'bold',
                              color: '#64748b'
                            }}
                          >
                            −
                          </button>
                          <span style={{ fontWeight: '600', minWidth: '45px', textAlign: 'center' }}>{inv.quantity}</span>
                          <button 
                            onClick={() => {
                              const nextQty = changeQuantity(inv.quantity, 1);
                              editMutation.mutate({ ...inv, quantity: nextQty });
                            }}
                            disabled={editMutation.isPending}
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              border: '1px solid #cbd5e1',
                              background: '#f8fafc',
                              cursor: 'pointer',
                              fontSize: '1rem',
                              fontWeight: 'bold',
                              color: '#64748b'
                            }}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td style={{ color: 'var(--color-text-muted)' }}>{inv.threshold}</td>
                      <td>
                        <span style={{ 
                          padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem',
                          background: isOptimal ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                          color: isOptimal ? '#15803d' : '#b91c1c',
                          fontWeight: '600'
                        }}>
                          {isOptimal ? 'Optimal' : 'Low Stock'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button 
                            className="btn btn-glass" 
                            style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                            onClick={() => {
                              setEditingItem(inv);
                              setIsEditModalOpen(true);
                            }}
                          >
                            <Edit size={14} /> Update
                          </button>
                          <button 
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                            onClick={() => handleDelete(inv)}
                            title="Delete Item"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredInventory.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                      No inventory items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Add Item Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Add New Ingredient</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setIsAddModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="form-group">
                <label>Ingredient Name *</label>
                <input
                  type="text"
                  required
                  value={newItem.item}
                  onChange={(e) => setNewItem({ ...newItem, item: e.target.value })}
                  placeholder="e.g. Flour, Sugar"
                />
              </div>

              <div className="form-group">
                <label>Current Quantity *</label>
                <input
                  type="text"
                  required
                  value={newItem.quantity}
                  onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                  placeholder="e.g. 10 kg, 5 liters, 20 pcs"
                />
              </div>

              <div className="form-group">
                <label>Low Stock Threshold *</label>
                <input
                  type="text"
                  required
                  value={newItem.threshold}
                  onChange={(e) => setNewItem({ ...newItem, threshold: e.target.value })}
                  placeholder="e.g. 2 kg, 1 liter, 5 pcs"
                />
              </div>

              <div className="form-actions" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={addMutation.isPending}>
                  {addMutation.isPending ? 'Adding...' : 'Add Ingredient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {isEditModalOpen && editingItem && (
        <div className="modal-overlay" onClick={() => {
          setIsEditModalOpen(false);
          setEditingItem(null);
        }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Update Stock / Threshold</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => {
                setIsEditModalOpen(false);
                setEditingItem(null);
              }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>Ingredient Name *</label>
                <input
                  type="text"
                  required
                  value={editingItem.item}
                  onChange={(e) => setEditingItem({ ...editingItem, item: e.target.value })}
                  placeholder="e.g. Flour, Sugar"
                />
              </div>

              <div className="form-group">
                <label>Current Quantity *</label>
                <input
                  type="text"
                  required
                  value={editingItem.quantity}
                  onChange={(e) => setEditingItem({ ...editingItem, quantity: e.target.value })}
                  placeholder="e.g. 10 kg, 5 liters"
                />
              </div>

              <div className="form-group">
                <label>Low Stock Threshold *</label>
                <input
                  type="text"
                  required
                  value={editingItem.threshold}
                  onChange={(e) => setEditingItem({ ...editingItem, threshold: e.target.value })}
                  placeholder="e.g. 2 kg, 1 liter"
                />
              </div>

              <div className="form-actions" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingItem(null);
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={editMutation.isPending}>
                  {editMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
