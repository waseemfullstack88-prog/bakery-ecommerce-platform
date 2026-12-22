import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Plus, Edit, Trash2, Loader2, X, Image as ImageIcon } from 'lucide-react';

const fetchCategories = async () => {
  const querySnapshot = await getDocs(collection(db, 'categories'));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const fetchProducts = async () => {
  const querySnapshot = await getDocs(collection(db, 'products'));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const convertToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
};

const Categories = () => {
  // Add Category states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '', emoji: '🎂', status: 'Active' });
  const [newCategoryImageFile, setNewCategoryImageFile] = useState(null);
  const [newCategoryImagePreview, setNewCategoryImagePreview] = useState(null);

  // Edit Category states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editCategoryImageFile, setEditCategoryImageFile] = useState(null);
  const [editCategoryImagePreview, setEditCategoryImagePreview] = useState(null);
  const [shouldRemoveCurrentImage, setShouldRemoveCurrentImage] = useState(false);

  const queryClient = useQueryClient();

  const { data: categories = [], isLoading: isCategoriesLoading, isError: isCategoriesError } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories
  });

  const { data: products = [], isLoading: isProductsLoading } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts
  });

  const addMutation = useMutation({
    mutationFn: async ({ categoryData, imageFile }) => {
      let imageUrl = '';
      if (imageFile) {
        imageUrl = await convertToBase64(imageFile);
      }
      const finalData = {
        ...categoryData,
        image: imageUrl,
        createdAt: new Date()
      };
      const docRef = await addDoc(collection(db, 'categories'), finalData);
      return { id: docRef.id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setIsAddModalOpen(false);
      setNewCategory({ name: '', emoji: '🎂', status: 'Active' });
      setNewCategoryImageFile(null);
      setNewCategoryImagePreview(null);
    }
  });

  const editMutation = useMutation({
    mutationFn: async ({ categoryData, imageFile, removeImage }) => {
      const { id, ...data } = categoryData;
      let imageUrl = data.image || '';

      if (removeImage) {
        imageUrl = '';
      }

      if (imageFile) {
        imageUrl = await convertToBase64(imageFile);
      }

      const finalData = {
        ...data,
        image: imageUrl,
        updatedAt: new Date()
      };
      const docRef = doc(db, 'categories', id);
      await updateDoc(docRef, finalData);
      return { id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsEditModalOpen(false);
      setEditingCategory(null);
      setEditCategoryImageFile(null);
      setEditCategoryImagePreview(null);
      setShouldRemoveCurrentImage(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await deleteDoc(doc(db, 'categories', id));
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newCategory.name) return;
    addMutation.mutate({
      categoryData: newCategory,
      imageFile: newCategoryImageFile
    });
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingCategory.name) return;
    editMutation.mutate({
      categoryData: editingCategory,
      imageFile: editCategoryImageFile,
      removeImage: shouldRemoveCurrentImage
    });
  };

  const handleDelete = (category) => {
    // Check if there are products in this category
    const count = products.filter(p => p.category?.toLowerCase() === category.name?.toLowerCase()).length;
    if (count > 0) {
      alert(`Cannot delete category "${category.name}" because it contains ${count} product(s). Please move the products to another category first.`);
      return;
    }

    if (window.confirm(`Are you sure you want to delete "${category.name}"?`)) {
      deleteMutation.mutate(category.id);
    }
  };

  const isLoading = isCategoriesLoading || isProductsLoading;
  const isError = isCategoriesError;

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>Categories Management</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Organize your products into categories.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          <Plus size={18} /> Add Category
        </button>
      </div>

      <div className="glass" style={{ padding: '1rem', overflowX: 'auto' }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
          </div>
        ) : isError ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
            Failed to load categories from database.
          </div>
        ) : (
          <table className="custom-table" style={{ minWidth: '800px' }}>
            <thead>
              <tr>
                <th>Icon/Image</th>
                <th>Category Name</th>
                <th>Products Count</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat, i) => {
                const count = products.filter(p => p.category?.toLowerCase() === cat.name?.toLowerCase()).length;
                return (
                  <tr key={cat.id || i}>
                    <td>
                      {cat.image ? (
                        <img 
                          src={cat.image} 
                          alt={cat.name} 
                          style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                        />
                      ) : (
                        <div style={{ fontSize: '24px', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', borderRadius: '8px' }}>
                          {cat.emoji || '🎂'}
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: '600' }}>{cat.name}</td>
                    <td>{count} items</td>
                    <td>
                      <span style={{ 
                        padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: '600',
                        background: cat.status === 'Active' || !cat.status ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                        color: cat.status === 'Active' || !cat.status ? '#15803d' : '#b91c1c'
                      }}>
                        {cat.status || 'Active'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', padding: '4px' }}
                          onClick={() => {
                            setEditingCategory(cat);
                            setIsEditModalOpen(true);
                            setShouldRemoveCurrentImage(false);
                          }}
                        >
                          <Edit size={18}/>
                        </button>
                        <button 
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                          onClick={() => handleDelete(cat)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 size={18}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {categories.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                    No categories found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Category Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Add New Category</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setIsAddModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="form-group">
                <label>Category Name *</label>
                <input
                  type="text"
                  required
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  placeholder="e.g. Cupcakes, Brownies"
                />
              </div>

              <div className="form-group">
                <label>Emoji Icon (used if no image is uploaded)</label>
                <input
                  type="text"
                  value={newCategory.emoji}
                  onChange={(e) => setNewCategory({ ...newCategory, emoji: e.target.value })}
                  placeholder="e.g. 🧁, 🍩"
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <select
                  value={newCategory.status}
                  onChange={(e) => setNewCategory({ ...newCategory, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>

              <div className="form-group">
                <label>Category Image/Icon</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      setNewCategoryImageFile(file);
                      setNewCategoryImagePreview(URL.createObjectURL(file));
                    }
                  }}
                  style={{ border: 'none', padding: '6px 0' }}
                />
                {newCategoryImagePreview && (
                  <div style={{ marginTop: '10px', textAlign: 'center', position: 'relative', display: 'inline-block' }}>
                    <img src={newCategoryImagePreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                    <button
                      type="button"
                      style={{ display: 'block', margin: '8px auto 0 auto', background: '#cbd5e1', color: '#334155', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '0.8rem', cursor: 'pointer' }}
                      onClick={() => {
                        setNewCategoryImageFile(null);
                        setNewCategoryImagePreview(null);
                      }}
                    >
                      Remove Selected
                    </button>
                  </div>
                )}
              </div>

              <div className="form-actions" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={addMutation.isPending}>
                  {addMutation.isPending ? 'Adding Category...' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Category Modal */}
      {isEditModalOpen && editingCategory && (
        <div className="modal-overlay" onClick={() => {
          setIsEditModalOpen(false);
          setEditingCategory(null);
        }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Edit Category</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => {
                setIsEditModalOpen(false);
                setEditingCategory(null);
              }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>Category Name *</label>
                <input
                  type="text"
                  required
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  placeholder="e.g. Cupcakes, Brownies"
                />
              </div>

              <div className="form-group">
                <label>Emoji Icon (used if no image is uploaded)</label>
                <input
                  type="text"
                  value={editingCategory.emoji || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, emoji: e.target.value })}
                  placeholder="e.g. 🧁, 🍩"
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <select
                  value={editingCategory.status || 'Active'}
                  onChange={(e) => setEditingCategory({ ...editingCategory, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>

              <div className="form-group">
                <label>Category Image/Icon</label>
                {editingCategory.image && !shouldRemoveCurrentImage ? (
                  <div style={{ margin: '10px 0', textAlign: 'center' }}>
                    <img src={editingCategory.image} alt="Current category icon" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                    <button
                      type="button"
                      style={{ display: 'block', margin: '8px auto 0 auto', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '0.8rem', cursor: 'pointer' }}
                      onClick={() => setShouldRemoveCurrentImage(true)}
                    >
                      Remove Current Image
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setEditCategoryImageFile(file);
                          setEditCategoryImagePreview(URL.createObjectURL(file));
                        }
                      }}
                      style={{ border: 'none', padding: '6px 0' }}
                    />
                    {editCategoryImagePreview && (
                      <div style={{ marginTop: '10px', textAlign: 'center' }}>
                        <img src={editCategoryImagePreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ display: 'block', margin: '8px auto 0 auto', padding: '4px 10px', fontSize: '0.8rem', cursor: 'pointer' }}
                          onClick={() => {
                            setEditCategoryImageFile(null);
                            setEditCategoryImagePreview(null);
                          }}
                        >
                          Remove Selected
                        </button>
                      </div>
                    )}
                    {shouldRemoveCurrentImage && (
                      <div style={{ fontSize: '0.85rem', color: '#dc2626', marginTop: '5px', fontWeight: '500' }}>
                        * Current image will be deleted upon saving.
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="form-actions" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingCategory(null);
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

export default Categories;
