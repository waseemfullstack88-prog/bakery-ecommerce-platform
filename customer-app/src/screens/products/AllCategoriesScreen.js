import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import CategoryCard from '../../components/CategoryCard';
import { CATEGORIES } from '../../constants/dummyData';
import { getAllCategories } from '../../firebase/productService';

const AllCategoriesScreen = () => {
  const navigation = useNavigation();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCats = async () => {
      try {
        const data = await getAllCategories();
        setCategories(data.length > 0 ? data.filter(c => c.status === 'Active' || !c.status) : CATEGORIES);
      } catch (e) {
        setCategories(CATEGORIES);
      } finally {
        setLoading(false);
      }
    };
    loadCats();
  }, []);

  const handleCategoryPress = (category) => {
    if (category.name.toLowerCase().includes('custom')) {
      navigation.navigate('CustomCakeBuilder', { initialCategory: category });
    } else {
      navigation.navigate('ProductList', { category: category.name, title: category.name });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.black} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Categories</Text>
        <View style={{ width: 24 }} />
      </View>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={categories}
          renderItem={({ item }) => <CategoryCard category={item} onPress={() => handleCategoryPress(item)} />}
          keyExtractor={item => item.id || item.name}
          numColumns={3}
          contentContainerStyle={styles.categoryGrid}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 50, paddingBottom: 16,
    backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  categoryGrid: { paddingHorizontal: 8, paddingTop: 16, paddingBottom: 40 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

export default AllCategoriesScreen;
