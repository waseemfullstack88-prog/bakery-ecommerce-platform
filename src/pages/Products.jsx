import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Plus, Search, Filter, Edit, Trash2, Image as ImageIcon, Loader2, X } from 'lucide-react';
import './Products.css';

const fetchProducts = async () => {
  const querySnapshot = await getDocs(collection(db, 'products'));
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

const fetchCategories = async () => {
  const querySnapshot = await getDocs(collection(db, 'categories'));
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

const convertToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
};

const Products = () => {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');

  useEffect(() => {
    const term = searchParams.get('search');
    if (term !== null) {
      setSearchTerm(term);
    }
  }, [searchParams]);

  // Add Product states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', category: 'Cake', price: '', stock: 99, featured: false });
  const [newProductImageFile, setNewProductImageFile] = useState(null);
  const [newProductImagePreview, setNewProductImagePreview] = useState(null);

  // Edit Product states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editProductImageFile, setEditProductImageFile] = useState(null);
  const [editProductImagePreview, setEditProductImagePreview] = useState(null);
  const [shouldRemoveCurrentImage, setShouldRemoveCurrentImage] = useState(false);

  const queryClient = useQueryClient();

  const { data: products = [], isLoading, isError, error } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories
  });

  const activeCategories = categories.length > 0
    ? categories.filter(c => c.status === 'Active' || !c.status).map(c => c.name)
    : ['Cake', 'cup cake', 'donuts', 'Custom cakes', 'weednig cakes'];

  const defaultCategory = activeCategories[0] || 'Cake';

  const addProductMutation = useMutation({
    mutationFn: async ({ productData, imageFile }) => {
      let imageUrl = '';
      if (imageFile) {
        imageUrl = await convertToBase64(imageFile);
      }

      const finalData = {
        ...productData,
        image: imageUrl,
        featured: !!productData.featured,
        isFeatured: !!productData.featured
      };
      const docRef = await addDoc(collection(db, 'products'), finalData);
      return { id: docRef.id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsAddModalOpen(false);
      setNewProduct({ name: '', category: 'Cake', price: '', stock: 99, featured: false });
      setNewProductImageFile(null);
      setNewProductImagePreview(null);
    }
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) return;

    addProductMutation.mutate({
      productData: {
        ...newProduct,
        price: parseFloat(newProduct.price) || 0,
        stock: parseInt(newProduct.stock, 10) || 0
      },
      imageFile: newProductImageFile
    });
  };

  const editProductMutation = useMutation({
    mutationFn: async ({ productData, imageFile, removeImage }) => {
      const { id, ...data } = productData;
      let imageUrl = data.image || '';

      if (removeImage) {
        imageUrl = '';
      }

      // Upload new image if provided
      if (imageFile) {
        imageUrl = await convertToBase64(imageFile);
      }

      const finalData = { ...data, image: imageUrl, isFeatured: !!data.featured };
      const docRef = doc(db, 'products', id);
      await updateDoc(docRef, finalData);
      return { id, ...finalData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsEditModalOpen(false);
      setEditingProduct(null);
      setEditProductImageFile(null);
      setEditProductImagePreview(null);
      setShouldRemoveCurrentImage(false);
    }
  });

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingProduct.name || !editingProduct.price) return;

    editProductMutation.mutate({
      productData: {
        ...editingProduct,
        price: parseFloat(editingProduct.price) || 0,
        stock: parseInt(editingProduct.stock, 10) || 0,
      },
      imageFile: editProductImageFile,
      removeImage: shouldRemoveCurrentImage
    });
  };

  const deleteProductMutation = useMutation({
    mutationFn: async (product) => {
      const { id } = product;
      await deleteDoc(doc(db, 'products', id));
      return id;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData(['products'], (old) => old ? old.filter(p => p.id !== deletedId) : []);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });

  const handleDelete = (product) => {
    if (window.confirm(`Are you sure you want to delete "${product.name}"?`)) {
      deleteProductMutation.mutate(product);
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'All Categories' || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="products-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Product Management</h1>
          <p>Add, edit, or remove bakery products.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          <Plus size={18} />
          Add Product
        </button>
      </div>

      <div className="glass-panel controls-bar">
        <div className="search-box" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={18} className="icon" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingRight: searchTerm ? '30px' : '10px' }}
          />
          {searchTerm && (
            <X 
              size={16} 
              onClick={() => setSearchTerm('')} 
              style={{ position: 'absolute', right: '10px', cursor: 'pointer', color: 'var(--color-text-muted)' }} 
            />
          )}
        </div>
        <div className="filter-box">
          <Filter size={18} className="icon" />
          <select
            style={{ cursor: 'pointer' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All Categories">All Categories</option>
            {activeCategories.map(catName => (
              <option key={catName} value={catName}>{catName}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
        </div>
      ) : isError ? (
        <div className="glass" style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
          Failed to load products from database.<br />
          Error: {error?.message}
        </div>
      ) : (
        <div className="products-grid">
          {filteredProducts.map((product) => (
            <div key={product.id} className="product-card glass">
              <div className="product-image-placeholder" style={{ background: 'none' }}>
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <ImageIcon size={40} className="placeholder-icon" style={{ display: 'block', margin: 'auto' }} />
                )}
                {product.featured && <span className="featured-badge">Featured</span>}
              </div>
              <div className="product-info">
                <span className="product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <div className="product-meta">
                  <span className="price">
                    PKR {parseFloat(product.price).toLocaleString()}
                    {((product.category || '').toLowerCase().includes('cake') && !(product.category || '').toLowerCase().includes('cupcake') && !(product.category || '').toLowerCase().includes('cup')) ? ' / lb' : ''}
                  </span>
                  <span className={`stock ${product.stock <= 0 ? 'low' : ''}`}>
                    {product.stock > 0 ? 'Stock In' : 'Stock Out'}
                  </span>
                </div>
                <div className="product-actions">
                  <button
                    className="btn-icon edit"
                    onClick={() => {
                      setEditingProduct(product);
                      setIsEditModalOpen(true);
                      setShouldRemoveCurrentImage(false);
                    }}
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    className="btn-icon delete"
                    onClick={() => handleDelete(product)}
                    disabled={deleteProductMutation.isPending}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filteredProducts.length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              No products found.
            </div>
          )}
        </div>
      )}

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => {
          setIsAddModalOpen(false);
          setNewProductImageFile(null);
          setNewProductImagePreview(null);
        }}>
          <div className="modal-content-fixed" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add New Product</h2>
            </div>
            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', margin: 0 }}>
              <div className="modal-body">
                <div className="form-group">
                <label>Product Name *</label>
                <input
                  type="text"
                  required
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="e.g. Chocolate Truffle Cake"
                />
              </div>

              <div className="form-group">
                <label>Category</label>
                <select
                  value={newProduct.category || defaultCategory}
                  onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                >
                  {activeCategories.map(catName => (
                    <option key={catName} value={catName}>{catName}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Price (PKR) *</label>
                <input
                  type="number"
                  step="1"
                  required
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  placeholder="e.g. 1200"
                />
                <span className="form-help-text" style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '4px', display: 'block' }}>
                  {newProduct.category === 'Cakes' || newProduct.category === 'Wedding Cakes' || newProduct.category?.toLowerCase().includes('cake')
                    ? 'Note: Price entered represents per Unit Quantity.'
                    : newProduct.category === 'Cupcakes'
                      ? 'Note: Price entered represents 1 cupcake.'
                      : newProduct.category === 'Brownies'
                        ? 'Note: Price entered represents 1 brownie.'
                        : 'Note: Price entered represents 1 unit of this product.'}
                </span>
              </div>

              <div className="form-group">
                <label>Description (Optional)</label>
                <textarea
                  value={newProduct.description || ''}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  placeholder="Enter a brief product description..."
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label>Stock Status *</label>
                <select
                  style={{ cursor: 'pointer' }}
                  value={newProduct.stock > 0 ? 'in' : 'out'}
                  onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value === 'in' ? 99 : 0 })}
                >
                  <option value="in">Stock In</option>
                  <option value="out">Stock Out</option>
                </select>
              </div>

              <div className="form-group checkbox-group" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', margin: '10px 0' }}>
                <input
                  type="checkbox"
                  id="new-featured"
                  checked={newProduct.featured || false}
                  onChange={(e) => setNewProduct({ ...newProduct, featured: e.target.checked })}
                  style={{ width: 'auto', cursor: 'pointer' }}
                />
                <label htmlFor="new-featured" style={{ marginBottom: 0, cursor: 'pointer', fontWeight: '500' }}>Featured Product (show in homepage carousel)</label>
              </div>

              <div className="form-group">
                <label>Product Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      setNewProductImageFile(file);
                      setNewProductImagePreview(URL.createObjectURL(file));
                    }
                  }}
                  style={{ border: 'none', padding: '6px 0' }}
                />
                {newProductImagePreview && (
                  <div style={{ marginTop: '10px', textAlign: 'center', position: 'relative', display: 'inline-block' }}>
                    <img src={newProductImagePreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                    <button
                      type="button"
                      style={{ display: 'block', margin: '8px auto 0 auto', background: '#cbd5e1', color: '#334155', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '0.8rem', cursor: 'pointer' }}
                      onClick={() => {
                        setNewProductImageFile(null);
                        setNewProductImagePreview(null);
                      }}
                    >
                      Remove Selected
                    </button>
                  </div>
                )}
              </div>

              </div>
              <div className="modal-footer form-actions" style={{ margin: 0, borderTop: 'none' }}>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setIsAddModalOpen(false);
                  setNewProductImageFile(null);
                  setNewProductImagePreview(null);
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={addProductMutation.isPending}>
                  {addProductMutation.isPending ? 'Adding Product...' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {isEditModalOpen && editingProduct && (
        <div className="modal-overlay" onClick={() => {
          setIsEditModalOpen(false);
          setEditingProduct(null);
          setEditProductImageFile(null);
          setEditProductImagePreview(null);
          setShouldRemoveCurrentImage(false);
        }}>
          <div className="modal-content-fixed" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Product</h2>
            </div>
            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', margin: 0 }}>
              <div className="modal-body">
                <div className="form-group">
                <label>Product Name *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="e.g. Chocolate Truffle Cake"
                />
              </div>

              <div className="form-group">
                <label>Category</label>
                <select
                  value={editingProduct.category || defaultCategory}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                >
                  {activeCategories.map(catName => (
                    <option key={catName} value={catName}>{catName}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Price (PKR) *</label>
                <input
                  type="number"
                  step="1"
                  required
                  value={editingProduct.price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                  placeholder="e.g. 1200"
                />
                <span className="form-help-text" style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '4px', display: 'block' }}>
                  {editingProduct.category === 'Cakes' || editingProduct.category === 'Wedding Cakes' || editingProduct.category?.toLowerCase().includes('cake')
                    ? 'Note: Price entered represents per Unit Quantity.'
                    : editingProduct.category === 'Cupcakes'
                      ? 'Note: Price entered represents 1 cupcake.'
                      : editingProduct.category === 'Brownies'
                        ? 'Note: Price entered represents 1 brownie.'
                        : 'Note: Price entered represents 1 unit of this product.'}
                </span>
              </div>

              <div className="form-group">
                <label>Description (Optional)</label>
                <textarea
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  placeholder="Enter a brief product description..."
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label>Stock Status *</label>
                <select
                  style={{ cursor: 'pointer' }}
                  value={editingProduct.stock > 0 ? 'in' : 'out'}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value === 'in' ? 99 : 0 })}
                >
                  <option value="in">Stock In</option>
                  <option value="out">Stock Out</option>
                </select>
              </div>

              <div className="form-group checkbox-group" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', margin: '10px 0' }}>
                <input
                  type="checkbox"
                  id="edit-featured"
                  checked={editingProduct.featured || false}
                  onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked })}
                  style={{ width: 'auto', cursor: 'pointer' }}
                />
                <label htmlFor="edit-featured" style={{ marginBottom: 0, cursor: 'pointer', fontWeight: '500' }}>Featured Product (show in homepage carousel)</label>
              </div>

              <div className="form-group">
                <label>Product Image</label>
                {editingProduct.image && !shouldRemoveCurrentImage ? (
                  <div style={{ margin: '10px 0', textAlign: 'center' }}>
                    <img src={editingProduct.image} alt="Current product" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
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
                          setEditProductImageFile(file);
                          setEditProductImagePreview(URL.createObjectURL(file));
                        }
                      }}
                      style={{ border: 'none', padding: '6px 0' }}
                    />
                    {editProductImagePreview && (
                      <div style={{ marginTop: '10px', textAlign: 'center' }}>
                        <img src={editProductImagePreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ display: 'block', margin: '8px auto 0 auto', padding: '4px 10px', fontSize: '0.8rem', cursor: 'pointer' }}
                          onClick={() => {
                            setEditProductImageFile(null);
                            setEditProductImagePreview(null);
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

              </div>
              <div className="modal-footer form-actions" style={{ margin: 0, borderTop: 'none' }}>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingProduct(null);
                  setEditProductImageFile(null);
                  setEditProductImagePreview(null);
                  setShouldRemoveCurrentImage(false);
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={editProductMutation.isPending}>
                  {editProductMutation.isPending ? 'Saving Product...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
