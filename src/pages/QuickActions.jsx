import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Plus, Edit, Trash2, Loader2, X, Zap } from 'lucide-react';

const fetchQuickActions = async () => {
  const querySnapshot = await getDocs(collection(db, 'quick_actions'));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const fetchCategories = async () => {
  const querySnapshot = await getDocs(collection(db, 'categories'));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const QuickActions = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newAction, setNewAction] = useState({ label: '', emoji: '🎉', category: 'Cake', status: 'Active' });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingAction, setEditingAction] = useState(null);

  const queryClient = useQueryClient();

  const { data: quickActions = [], isLoading: isActionsLoading, isError: isActionsError } = useQuery({
    queryKey: ['quick_actions'],
    queryFn: fetchQuickActions
  });

  const { data: categories = [], isLoading: isCategoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories
  });

  const activeCategoryNames = categories
    .filter(c => c.status === 'Active' || !c.status)
    .map(c => c.name);

  // Default fallback categories in case DB is empty
  const availableCategories = activeCategoryNames.length > 0 
    ? activeCategoryNames 
    : ['Cake', 'cup cake', 'donuts', 'Custom cakes', 'weednig cakes'];

  const addMutation = useMutation({
    mutationFn: async (actionData) => {
      const finalData = {
        ...actionData,
        createdAt: new Date()
      };
      const docRef = await addDoc(collection(db, 'quick_actions'), finalData);
      return { id: docRef.id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quick_actions'] });
      setIsAddModalOpen(false);
      setNewAction({ label: '', emoji: '🎉', category: 'Cake', status: 'Active' });
    }
  });

  const editMutation = useMutation({
    mutationFn: async (actionData) => {
      const { id, ...data } = actionData;
      const finalData = {
        ...data,
        updatedAt: new Date()
      };
      const docRef = doc(db, 'quick_actions', id);
      await updateDoc(docRef, finalData);
      return { id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quick_actions'] });
      setIsEditModalOpen(false);
      setEditingAction(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await deleteDoc(doc(db, 'quick_actions', id));
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quick_actions'] });
    }
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newAction.label) return;
    addMutation.mutate(newAction);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingAction.label) return;
    editMutation.mutate(editingAction);
  };

  const handleDelete = (action) => {
    if (window.confirm(`Are you sure you want to delete "${action.label}"?`)) {
      deleteMutation.mutate(action.id);
    }
  };

  const isLoading = isActionsLoading || isCategoriesLoading;
  const isError = isActionsError;

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>Shop by Occasion Management</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Configure quick-access categories for the customer app home screen.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          <Plus size={18} /> Add Occasion
        </button>
      </div>

      <div className="glass" style={{ padding: '1rem', overflowX: 'auto' }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
          </div>
        ) : isError ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
            Failed to load shop by occasion from database.
          </div>
        ) : (
          <table className="custom-table" style={{ minWidth: '800px' }}>
            <thead>
              <tr>
                <th>Emoji Icon</th>
                <th>Occasion Label</th>
                <th>Mapped Category / Action</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quickActions.map((action, i) => (
                <tr key={action.id || i}>
                  <td>
                    <div style={{ fontSize: '24px', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', borderRadius: '8px' }}>
                      {action.emoji || '🎉'}
                    </div>
                  </td>
                  <td style={{ fontWeight: '600' }}>{action.label}</td>
                  <td>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: '600',
                      background: 'rgba(135,206,235,0.15)',
                      color: 'var(--color-primary-dark)'
                    }}>
                      {action.category === 'custom_builder' ? '⚙️ Custom Cake Builder' : action.category}
                    </span>
                  </td>
                  <td>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: '600',
                      background: action.status === 'Active' || !action.status ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                      color: action.status === 'Active' || !action.status ? '#15803d' : '#b91c1c'
                    }}>
                      {action.status || 'Active'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', padding: '4px' }}
                        onClick={() => {
                          setEditingAction(action);
                          setIsEditModalOpen(true);
                        }}
                      >
                        <Edit size={18}/>
                      </button>
                      <button 
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                        onClick={() => handleDelete(action)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 size={18}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {quickActions.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                    No occasions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Quick Action Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Add Occasion</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setIsAddModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="form-group">
                <label>Action Label *</label>
                <input
                  type="text"
                  required
                  value={newAction.label}
                  onChange={(e) => setNewAction({ ...newAction, label: e.target.value })}
                  placeholder="e.g. Birthday Cakes, Engagement"
                />
              </div>

              <div className="form-group">
                <label>Emoji Icon *</label>
                <input
                  type="text"
                  required
                  value={newAction.emoji}
                  onChange={(e) => setNewAction({ ...newAction, emoji: e.target.value })}
                  placeholder="e.g. 🎉, 🎂"
                />
              </div>

              <div className="form-group">
                <label>Mapped Category / Target *</label>
                <select
                  value={newAction.category}
                  onChange={(e) => setNewAction({ ...newAction, category: e.target.value })}
                >
                  {availableCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="custom_builder">Custom Cake Builder (Special Screen)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Status</label>
                <select
                  value={newAction.status}
                  onChange={(e) => setNewAction({ ...newAction, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>

              <div className="form-actions" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={addMutation.isPending}>
                  {addMutation.isPending ? 'Adding...' : 'Add Occasion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Quick Action Modal */}
      {isEditModalOpen && editingAction && (
        <div className="modal-overlay" onClick={() => {
          setIsEditModalOpen(false);
          setEditingAction(null);
        }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Edit Occasion</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => {
                setIsEditModalOpen(false);
                setEditingAction(null);
              }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>Action Label *</label>
                <input
                  type="text"
                  required
                  value={editingAction.label}
                  onChange={(e) => setEditingAction({ ...editingAction, label: e.target.value })}
                  placeholder="e.g. Birthday Cakes, Engagement"
                />
              </div>

              <div className="form-group">
                <label>Emoji Icon *</label>
                <input
                  type="text"
                  required
                  value={editingAction.emoji || ''}
                  onChange={(e) => setEditingAction({ ...editingAction, emoji: e.target.value })}
                  placeholder="e.g. 🎉, 🎂"
                />
              </div>

              <div className="form-group">
                <label>Mapped Category / Target *</label>
                <select
                  value={editingAction.category || 'Cake'}
                  onChange={(e) => setEditingAction({ ...editingAction, category: e.target.value })}
                >
                  {availableCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="custom_builder">Custom Cake Builder (Special Screen)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Status</label>
                <select
                  value={editingAction.status || 'Active'}
                  onChange={(e) => setEditingAction({ ...editingAction, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>

              <div className="form-actions" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingAction(null);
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

export default QuickActions;
