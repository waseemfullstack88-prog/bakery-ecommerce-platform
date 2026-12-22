import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useRecentlyViewed } from '../../../hooks/useRecentlyViewed';
import { getAllProducts } from '../../../firebase/productService';
import { PRODUCTS } from '../../../constants/dummyData';
import COLORS from '../../../constants/colors';
import { SIZES } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import ProductCard from '../../../components/ProductCard';
import EmptyState from '../../../components/EmptyState';
import SkeletonLoader from '../../../components/SkeletonLoader';

export default function RecentlyViewedScreen() {
  const navigation = useNavigation();
  const { recentlyViewed } = useRecentlyViewed();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllProducts = async () => {
      try {
        const dbProducts = await getAllProducts();
        setProducts(dbProducts.length > 0 ? dbProducts : PRODUCTS);
      } catch (error) {
        console.error('Failed to load products in recently viewed screen:', error);
        setProducts(PRODUCTS);
      } finally {
        setLoading(false);
      }
    };

    fetchAllProducts();
  }, []);

  // Map recently viewed IDs to live database products to ensure correct up-to-date data
  const liveRecentProducts = recentlyViewed
    .map(recentItem => products.find(p => p.id === recentItem.id))
    .filter(p => p !== undefined)
    .slice(0, 6);

  const handleProductPress = (product) => {
    if (product.category === 'Custom Cakes') {
      navigation.navigate('CustomCakeBuilder');
    } else {
      navigation.navigate('ProductDetail', { product });
    }
  };

  const handleAddToCart = (product) => {
    if (product.category === 'Custom Cakes') {
      navigation.navigate('CustomCakeBuilder');
    } else {
      navigation.navigate('ProductDetail', { product });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recently Viewed</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <View style={styles.skeletonRow}>
            <SkeletonLoader width="46%" height={200} borderRadius={16} style={{ margin: '2%' }} />
            <SkeletonLoader width="46%" height={200} borderRadius={16} style={{ margin: '2%' }} />
          </View>
          <View style={styles.skeletonRow}>
            <SkeletonLoader width="46%" height={200} borderRadius={16} style={{ margin: '2%' }} />
            <SkeletonLoader width="46%" height={200} borderRadius={16} style={{ margin: '2%' }} />
          </View>
        </View>
      ) : (
        <FlatList
          data={liveRecentProducts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => handleProductPress(item)}
              onAddToCart={() => handleAddToCart(item)}
            />
          )}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              icon="time-outline"
              title="No Recent History"
              subtitle="Start exploring our menu to see your recently viewed items!"
              buttonLabel="Browse Menu"
              onButtonPress={() => navigation.navigate('ProductList', { title: 'All Products' })}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.spacingMd, paddingVertical: SIZES.spacingSm,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primaryDark },
  loaderContainer: { padding: SIZES.spacingMd },
  skeletonRow: { flexDirection: 'row', justifyContent: 'space-between' },
  listContent: { paddingHorizontal: 10, paddingBottom: 30, paddingTop: 10 },
});
