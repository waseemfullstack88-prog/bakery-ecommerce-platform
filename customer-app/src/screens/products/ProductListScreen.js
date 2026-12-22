// src/screens/products/ProductListScreen.js
// Shows filtered/full product list with category pills and sorting

import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { COLORS } from '../../constants/colors';
import { CATEGORIES } from '../../constants/dummyData';
import { getAllProducts, getProductsByCategory, getAllCategories, getFeaturedProducts } from '../../firebase/productService';
import ProductCard from '../../components/ProductCard';

const SORT_OPTIONS = [
  { label: 'Default', value: 'default' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Rating', value: 'rating' },
];

const ProductListScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { category, title, featuredOnly, occasion } = route.params || {};

  // ─── State ───
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState(category || 'All');
  const [sortBy, setSortBy] = useState('default');
  const [showSort, setShowSort] = useState(false);
  const [dbCategories, setDbCategories] = useState(['All']);

  // ─── Fetch categories ───
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const data = await getAllCategories();
        const activeCats = data.length > 0 
          ? data.filter(c => c.status === 'Active' || !c.status).map(c => c.name)
          : CATEGORIES.map(c => c.name);
        setDbCategories(['All', ...activeCats]);
      } catch (error) {
        console.error(error);
        setDbCategories(['All', ...CATEGORIES.map(c => c.name)]);
      }
    };
    fetchCats();
  }, []);

  // ─── Fetch products ───
  useEffect(() => {
    loadProducts();
  }, [activeFilter]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      let data;
      if (featuredOnly) {
        data = await getFeaturedProducts();
        if (activeFilter !== 'All') {
          data = data.filter(p => p.category === activeFilter);
        }
      } else {
        if (occasion) {
          const allProds = await getAllProducts();
          const keyword = occasion.toLowerCase().replace('cakes', '').replace('cake', '').trim();
          data = allProds.filter(p => 
            p.name?.toLowerCase().includes(keyword) || 
            p.description?.toLowerCase().includes(keyword) ||
            p.category?.toLowerCase().includes(keyword)
          );
        } else if (activeFilter === 'All') {
          data = await getAllProducts();
        } else {
          // Robust client-side filtering for category to handle case sensitivity and spaces
          const allProds = await getAllProducts();
          const targetCategory = activeFilter.toLowerCase().trim();
          data = allProds.filter(p => 
            p.category?.toLowerCase().trim() === targetCategory || 
            p.category?.toLowerCase().includes(targetCategory)
          );
        }
      }
      setProducts(data);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  // ─── Apply sorting ───
  const sortedProducts = [...products].sort((a, b) => {
    switch (sortBy) {
      case 'price_asc': return a.price - b.price;
      case 'price_desc': return b.price - a.price;
      case 'rating': return b.rating - a.rating;
      default: return 0;
    }
  });

  // ─── Handle product press ───
  const handleProductPress = (product) => {
    if (product.category?.toLowerCase() === 'custom cakes') {
      navigation.navigate('CustomCakeBuilder');
    } else {
      navigation.navigate('ProductDetail', { product });
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.black} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title || 'Products'}</Text>
        <TouchableOpacity onPress={() => setShowSort(!showSort)} style={styles.filterBtn}>
          <Ionicons name="filter" size={20} color={COLORS.black} />
        </TouchableOpacity>
      </View>

      {/* Sort dropdown */}
      {showSort && (
        <View style={styles.sortDropdown}>
          {SORT_OPTIONS.map(option => (
            <TouchableOpacity
              key={option.value}
              style={[styles.sortOption, sortBy === option.value && styles.sortOptionActive]}
              onPress={() => { setSortBy(option.value); setShowSort(false); }}
            >
              <Text style={[styles.sortOptionText, sortBy === option.value && styles.sortOptionTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Filter pills removed as per user request */}

      {/* Product grid */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : sortedProducts.length > 0 ? (
        <FlatList
          data={sortedProducts}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => handleProductPress(item)}
              onAddToCart={() => handleProductPress(item)}
            />
          )}
          keyExtractor={item => item.id}
          numColumns={2}
          contentContainerStyle={styles.productGrid}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🧁</Text>
          <Text style={styles.emptyText}>Coming Soon!</Text>
          <Text style={styles.emptySubtext}>We are creating delicious new things for you...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  filterBtn: {
    padding: 4,
  },
  sortDropdown: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sortOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  sortOptionActive: {
    backgroundColor: 'rgba(135, 206, 235, 0.15)',
  },
  sortOptionText: {
    fontSize: 14,
    color: COLORS.gray,
  },
  sortOptionTextActive: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  filterBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginRight: 10,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  pillTextActive: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  productGrid: {
    paddingHorizontal: 10,
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    backgroundColor: '#fffcf9', // elegant background for empty state
  },
  emptyEmoji: {
    fontSize: 60,
    marginBottom: 16,
    textShadowColor: 'rgba(219, 112, 147, 0.2)', // COLORS.primary glow
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 10,
  },
  emptyText: {
    fontSize: 24,
    color: COLORS.primaryDark,
    fontWeight: '900',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
    fontStyle: 'italic',
  },
});

export default ProductListScreen;
