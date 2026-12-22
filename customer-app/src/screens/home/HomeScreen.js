// src/screens/home/HomeScreen.js
// Main home screen with banners, categories, products, reviews, and Phase 4 polish

import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TextInput,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Image,
  ImageBackground,
  Alert,
  Linking,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { COLORS } from '../../constants/colors';
import { SIZES, SHADOWS } from '../../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { CATEGORIES, QUICK_ACTIONS } from '../../constants/dummyData';
import { getAllProducts, getBanners, getReviews, getAllCategories, getAllQuickActions, getHomeSliders, addReview } from '../../firebase/productService';
import { useCart } from '../../context/CartContext';
import { useNotifications } from '../../hooks/useNotifications';
import { useRecentlyViewed } from '../../hooks/useRecentlyViewed';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Toast from 'react-native-toast-message';


// Components
import BannerSlider from '../../components/BannerSlider';
import ImageGallerySlider from '../../components/ImageGallerySlider';
import CategoryCard from '../../components/CategoryCard';
import QuickActionCard from '../../components/QuickActionCard';
import ProductCard from '../../components/ProductCard';
import ReviewCard from '../../components/ReviewCard';
import SectionHeader from '../../components/SectionHeader';
import NotificationBadge from '../../components/NotificationBadge';
import { HomeScreenSkeleton } from '../../components/SkeletonLoader';
import AddReviewModal from '../../components/AddReviewModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const HomeScreen = () => {
  const navigation = useNavigation();
  const { cartCount, addToCart } = useCart();
  const { unreadCount } = useNotifications(navigation);
  const { recentlyViewed, addToRecentlyViewed } = useRecentlyViewed();

  // ─── State ───
  const [banners, setBanners] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [dbQuickActions, setDbQuickActions] = useState([]);
  const [homeSliders, setHomeSliders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [isAddReviewVisible, setIsAddReviewVisible] = useState(false);
  const [globalSettings, setGlobalSettings] = useState(null);
  const [isLogoModalVisible, setIsLogoModalVisible] = useState(false);

  // Dynamic pricing state synced from store settings
  const [pricingTiers, setPricingTiers] = useState([
    { id: 'sponge', name: 'Sponge / Cream', price: 1200 },
    { id: 'premium', name: 'Premium Flavors', price: 1500 },
    { id: 'fondant', name: 'Fondant Art', price: 2000 },
    { id: 'sculpted', name: '3D / Sculpted', price: 2500 },
  ]);

  // ─── Fetch data on mount ───
  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setGlobalSettings(data);
        if (data.customPricingTiers && Array.isArray(data.customPricingTiers)) {
          setPricingTiers(data.customPricingTiers);
        } else {
          // Fallback to legacy fields if pricing tiers aren't set up yet
          setPricingTiers([
            { id: 'sponge', name: 'Sponge / Cream', price: Number(data.customSpongePrice) || 1200 },
            { id: 'premium', name: 'Premium Flavors', price: Number(data.customPremiumPrice) || 1500 },
            { id: 'fondant', name: 'Fondant Art', price: Number(data.customFondantPrice) || 2000 },
            { id: 'sculpted', name: '3D / Sculpted', price: Number(data.customSculptedPrice) || 2500 },
          ]);
        }
      }
    });
    return () => unsub();
  }, []);


  const loadData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [bannersData, productsData, reviewsData, categoriesData, quickActionsData, slidersData] = await Promise.all([
        getBanners(),
        getAllProducts(),
        getReviews(5),
        getAllCategories(),
        getAllQuickActions(),
        getHomeSliders(),
      ]);
      setBanners(bannersData);
      setProducts(productsData);
      setReviews(reviewsData);
      setHomeSliders(slidersData);
      
      const activeCats = categoriesData.length > 0 
        ? categoriesData.filter(c => c.status === 'Active' || !c.status)
        : CATEGORIES;
      setDbCategories(activeCats);

      const activeActions = quickActionsData.length > 0
        ? quickActionsData.filter(q => q.status === 'Active' || !q.status)
        : QUICK_ACTIONS;
      setDbQuickActions(activeActions);
    } catch (error) {
      console.error('Error loading home data:', error);
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  };

  const onRefresh = () => {
    loadData(true);
  };

  // ─── Derived data ───
  const featuredProducts = products.filter(p => p.featured === true);
  const filteredProducts = searchQuery.trim()
    ? products.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const randomMenuProducts = React.useMemo(() => {
    if (!products || products.length <= 10) return products || [];
    const shuffled = [...products].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 10);
  }, [products]);

  // ─── Handlers ───
  const handleCategoryPress = (category) => {
    if (category.name.toLowerCase().includes('custom')) {
      navigation.navigate('CustomCakeBuilder', { initialCategory: category });
    } else {
      navigation.navigate('ProductList', { category: category.name, title: category.name });
    }
  };

  const handleQuickAction = (action) => {
    if (action.category === 'custom_builder') {
      navigation.navigate('CustomCakeBuilder');
    } else {
      navigation.navigate('ProductList', { category: null, occasion: action.label, title: action.label });
    }
  };

  const handleProductPress = (product) => {
    addToRecentlyViewed(product);
    if (product.category?.toLowerCase() === 'custom cakes') {
      navigation.navigate('CustomCakeBuilder');
    } else {
      navigation.navigate('ProductDetail', { product });
    }
  };

  const handleAddToCartAction = (product) => {
    addToCart(product, {}, 1);
    Toast.show({
      type: 'success',
      text1: 'Added to Cart!',
      text2: `${product.name} has been added successfully.`,
      position: 'top',
      topOffset: 60
    });
  };

  const handleSeeAllProducts = () => {
    navigation.navigate('ProductList', { category: null, title: 'All Products' });
  };

  const handleSeeAllFeaturedProducts = () => {
    navigation.navigate('ProductList', { category: null, title: 'Featured Products', featuredOnly: true });
  };

  const handleAddReview = async (reviewData) => {
    const result = await addReview(reviewData);
    if (result.success) {
      Alert.alert('Success', 'Your review has been submitted and is pending approval from the admin. Thank you!');
    } else {
      Alert.alert('Error', 'Failed to submit review. Please try again.');
    }
  };

  const handleSocialLink = async (platform) => {
    let url = '';
    switch (platform) {
      case 'whatsapp':
        const waNum = globalSettings?.whatsapp;
        url = waNum 
          ? (waNum.startsWith('http') ? waNum : `https://wa.me/${waNum.replace(/[^0-9]/g, '')}`) 
          : 'https://wa.me/923000000000';
        break;
      case 'instagram':
        url = globalSettings?.instagram || 'https://www.instagram.com/';
        break;
      case 'facebook':
        url = globalSettings?.facebook || 'https://www.facebook.com/';
        break;
    }
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Notice', `Unable to open ${platform}.`);
      }
    } catch (error) {
      console.error('An error occurred', error);
    }
  };

  // ─── Search results view ───
  if (searchQuery.trim()) {
    return (
      <View style={styles.container}>
        {/* Header */}
        {renderHeader()}
        {/* Search bar */}
        {renderSearchBar()}
        
        <View style={styles.searchResultsHeader}>
          <Text style={styles.searchCountText}>
            {filteredProducts.length} results for '{searchQuery}'
          </Text>
        </View>

        {/* Search results */}
        {filteredProducts.length > 0 ? (
          <FlatList
            data={filteredProducts}
            renderItem={({ item }) => (
              <ProductCard
                product={item}
                onPress={() => handleProductPress(item)}
                onAddToCart={() => handleProductPress(item)}
              />
            )}
            keyExtractor={item => item.id}
            numColumns={2}
            contentContainerStyle={styles.searchResults}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <View style={styles.emptySearch}>
            <Text style={styles.emptyEmoji}>😕</Text>
            <Text style={styles.emptyText}>No cakes found</Text>
            <Text style={styles.emptySubtext}>Try a different search term</Text>
          </View>
        )}
      </View>
    );
  }

  // ─── Header component ───
  function renderHeader() {
    return (
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => setIsLogoModalVisible(true)}>
            <Image 
              source={require('../../../assets/logo.png')} 
              style={styles.logoImage} 
              resizeMode="contain"
            />
          </TouchableOpacity>
          <Text style={styles.appName}>Alizay Baking</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIcon} onPress={() => navigation.navigate('NotificationsScreen')}>
            <Ionicons name="notifications-outline" size={24} color={COLORS.black} />
            <NotificationBadge count={unreadCount} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => navigation.navigate('MainTabs', { screen: 'CartTab' })}
          >
            <Ionicons name="cart-outline" size={24} color={COLORS.black} />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ─── Search bar component ───
  function renderSearchBar() {
    return (
      <View style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
        <Ionicons name="search" size={20} color={searchFocused ? COLORS.primary : COLORS.gray} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search for delicious cakes..."
          placeholderTextColor={COLORS.gray}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
        {searchQuery.length > 0 ? (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.searchClearBtn}>
            <Ionicons name="close-circle" size={20} color={COLORS.gray} />
          </TouchableOpacity>
        ) : (
          <View style={styles.searchFilterBtn}>
            <Ionicons name="options-outline" size={18} color={COLORS.primaryDark} />
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}

      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />
        }
      >
        {renderSearchBar()}

        <View style={styles.noticeCard}>
          <View style={styles.noticeBorder} />
          <Text style={styles.noticeText}>
            ⏰ Order at least 1 day or 4–6 hours before delivery
          </Text>
        </View>

        {loading ? <HomeScreenSkeleton /> : (
          <>
            {/* BANNER SLIDER */}
            <View style={{ paddingHorizontal: 16, marginBottom: 12, marginTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 22, fontWeight: '900', color: COLORS.primaryDark, letterSpacing: 0.5 }}>
                  Today's Offers
                </Text>
                <View style={{ 
                  backgroundColor: '#ffedd5', 
                  paddingHorizontal: 8, 
                  paddingVertical: 3, 
                  borderRadius: 12, 
                  marginLeft: 8,
                  borderWidth: 1,
                  borderColor: '#fdba74'
                }}>
                  <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#ea580c', textTransform: 'uppercase', letterSpacing: 1 }}>✨ Fresh Deals</Text>
                </View>
              </View>
              <Text style={{ fontSize: 13, color: COLORS.gray, marginTop: 4, fontStyle: 'italic' }}>
                Baked fresh daily with the finest ingredients.
              </Text>
            </View>
            <BannerSlider banners={banners} />

            {/* IMAGE GALLERY SLIDER */}
            {homeSliders && homeSliders.length > 0 && (
              <View style={{ marginTop: -12 }}>
                <ImageGallerySlider images={homeSliders} />
              </View>
            )}

            {/* QUICK ACTIONS */}
            <View style={styles.sectionSpacing}>
              <SectionHeader title="Shop by Occasion" uppercase={true} />
              <FlatList
                data={dbQuickActions}
                renderItem={({ item }) => <QuickActionCard action={item} onPress={() => handleQuickAction(item)} />}
                keyExtractor={item => item.id || item.label}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              />
            </View>

            {/* CATEGORIES */}
            <View style={styles.sectionSpacing}>
              <SectionHeader title="Shop by Category" actionLabel="See All" onAction={() => navigation.navigate('AllCategoriesScreen')} uppercase={true} />
              <FlatList
                data={dbCategories.slice(0, 6)}
                renderItem={({ item }) => <CategoryCard category={item} onPress={() => handleCategoryPress(item)} />}
                keyExtractor={item => item.id}
                numColumns={3}
                scrollEnabled={false}
                contentContainerStyle={styles.categoryGrid}
              />
            </View>

            {/* FEATURED PRODUCTS */}
            <View style={styles.sectionSpacing}>
              <SectionHeader title="Featured Products" actionLabel="See All" onAction={handleSeeAllFeaturedProducts} />
              <FlatList
                data={featuredProducts}
                renderItem={({ item }) => <ProductCard product={item} onPress={() => handleProductPress(item)} onAddToCart={() => handleAddToCartAction(item)} />}
                keyExtractor={item => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              />
            </View>

            {/* CUSTOM CAKE ORDER SECTION */}
            <View style={styles.sectionSpacing}>
              <SectionHeader title="Design Custom Cakes" />
              <TouchableOpacity 
                activeOpacity={0.9} 
                onPress={() => navigation.navigate('CustomCakeBuilder')}
                style={styles.customCakeBanner}
              >
                <LinearGradient
                  colors={[COLORS.primary, COLORS.primaryDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.customCakeGradient}
                >
                  <View style={styles.customCakeContent}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.customCakeBadge}>
                        <Text style={styles.customCakeBadgeText}>✨ 100% Personalized</Text>
                      </View>
                      
                      <Text style={styles.customCakeTitle}>Create Your Dream Order</Text>
                      <Text style={styles.customCakeSubtitle}>You can create anything like cupcakes, cakes, donuts, brownies...</Text>
                      
                      <View style={styles.miniPriceTable}>
                        {pricingTiers.map((tier, idx) => {
                          let emoji = '🍰';
                          const lowerName = tier.name.toLowerCase();
                          if (lowerName.includes('sponge') || lowerName.includes('cream')) emoji = '🎂';
                          else if (lowerName.includes('premium') || lowerName.includes('flavor') || lowerName.includes('chocolate')) emoji = '🍫';
                          else if (lowerName.includes('fondant') || lowerName.includes('art')) emoji = '🎨';
                          else if (lowerName.includes('3d') || lowerName.includes('sculpt') || lowerName.includes('special')) emoji = '🌟';
                          
                          return (
                            <View key={tier.id || idx} style={styles.miniPriceRow}>
                              <Text style={styles.priceRowText}>{emoji} {tier.name}</Text>
                              <Text style={styles.priceRowVal}>PKR {tier.price.toLocaleString()} / lb</Text>
                            </View>
                          );
                        })}
                      </View>
                      
                      <View style={styles.designBtn}>
                        <Text style={styles.designBtnText}>Design Now</Text>
                      </View>
                    </View>
                    
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* RECENTLY VIEWED (Phase 4) */}
            {recentlyViewed.length > 0 && (
              <View style={styles.sectionSpacing}>
                <SectionHeader title="Recently Viewed" actionLabel="Clear" onAction={() => {}} />
                <FlatList
                  data={recentlyViewed}
                  renderItem={({ item }) => <ProductCard product={item} onPress={() => handleProductPress(item)} onAddToCart={() => handleAddToCartAction(item)} />}
                  keyExtractor={item => item.id}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalList}
                />
              </View>
            )}

            {/* ALL PRODUCTS GRID */}
            <View style={styles.sectionSpacing}>
              <SectionHeader title="Our Menu" actionLabel="View More" onAction={handleSeeAllProducts} />
              <FlatList
                data={randomMenuProducts}
                renderItem={({ item }) => <ProductCard product={item} onPress={() => handleProductPress(item)} onAddToCart={() => handleAddToCartAction(item)} />}
                keyExtractor={item => item.id}
                numColumns={2}
                scrollEnabled={false}
                contentContainerStyle={styles.productGrid}
              />
              {products.length > 10 && (
                <TouchableOpacity 
                  style={{ backgroundColor: COLORS.primaryLight, padding: 12, borderRadius: 12, alignItems: 'center', marginTop: 10, marginHorizontal: SIZES.spacingMd }}
                  onPress={handleSeeAllProducts}
                >
                  <Text style={{ color: COLORS.primaryDark, fontWeight: 'bold', fontSize: 14 }}>See All Products ({products.length})</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* REVIEWS */}
            <View style={styles.sectionSpacing}>
              <SectionHeader title="Our Customer Reviews" />
              <FlatList
                data={reviews}
                renderItem={({ item }) => <ReviewCard review={item} />}
                keyExtractor={item => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              />
              
              <TouchableOpacity 
                style={{ 
                  backgroundColor: COLORS.primary, 
                  padding: 14, 
                  borderRadius: 12, 
                  alignItems: 'center', 
                  marginTop: 16, 
                  marginHorizontal: 16,
                  shadowColor: COLORS.primary,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 8,
                  elevation: 4
                }}
                onPress={() => setIsAddReviewVisible(true)}
              >
                <Text style={{ color: COLORS.white, fontWeight: 'bold', fontSize: 15 }}>Add Your Review</Text>
              </TouchableOpacity>
            </View>

            {/* FOOTER SECTION */}
            <View style={styles.footerContainer}>
              <View style={styles.footerTop}>
                <TouchableOpacity onPress={() => setIsLogoModalVisible(true)}>
                  <Image 
                    source={require('../../../assets/logo.png')} 
                    style={styles.footerLogo} 
                    resizeMode="contain" 
                  />
                </TouchableOpacity>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.footerBrand}>Alizay Baking</Text>
                </View>
              </View>
              
              <Text style={styles.footerDesc}>
                Make moments of joy with every bite. Baked fresh daily with the finest ingredients to bring you the most delicious and beautiful cakes for your special occasions.
              </Text>

              <View style={styles.socialContainer}>
                <TouchableOpacity style={styles.socialIconBtn} onPress={() => handleSocialLink('whatsapp')}>
                  <Ionicons name="logo-whatsapp" size={22} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.socialIconBtn} onPress={() => handleSocialLink('instagram')}>
                  <Ionicons name="logo-instagram" size={22} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.socialIconBtn} onPress={() => handleSocialLink('facebook')}>
                  <Ionicons name="logo-facebook" size={22} color={COLORS.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.footerBottom}>
                <Text style={styles.footerCopyright}>
                  © {new Date().getFullYear()} Alizay Baking. All rights reserved.
                </Text>
              </View>

              {/* Decorative Floral Branch */}
              <Image 
                source={require('../../../assets/branch.png')} 
                style={{
                  position: 'absolute',
                  right: -30,
                  bottom: -10,
                  width: 180,
                  height: 300,
                  opacity: 0.15,
                  transform: [{ rotate: '-15deg' }]
                }}
                resizeMode="contain"
              />
            </View>

            <View style={styles.footerSpace} />
          </>
        )}
      </ScrollView>

      <AddReviewModal 
        visible={isAddReviewVisible} 
        onClose={() => setIsAddReviewVisible(false)} 
        onSubmit={handleAddReview} 
      />

      <Modal visible={isLogoModalVisible} transparent animationType="fade" onRequestClose={() => setIsLogoModalVisible(false)}>
        <TouchableWithoutFeedback onPress={() => setIsLogoModalVisible(false)}>
          <View style={styles.logoModalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.logoModalContent}>
                <Image 
                  source={require('../../../assets/logo.png')} 
                  style={styles.fullScreenLogo} 
                  resizeMode="contain" 
                />
                <TouchableOpacity style={styles.closeLogoBtn} onPress={() => setIsLogoModalVisible(false)}>
                  <Ionicons name="close" size={32} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, paddingTop: 50,
    backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoImage: { width: 34, height: 34, borderRadius: 17, overflow: 'hidden', marginRight: 4 },
  appName: { fontSize: 20, fontWeight: 'bold', color: COLORS.black },
  headerRight: { flexDirection: 'row', gap: 12 },
  headerIcon: { position: 'relative', padding: 4 },
  cartBadge: {
    position: 'absolute', top: -2, right: -4, backgroundColor: COLORS.error,
    width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', zIndex: 10
  },
  cartBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: 'bold' },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    borderRadius: 16, height: 50, marginHorizontal: 16, marginTop: 12,
    paddingHorizontal: 16, gap: 12, borderWidth: 1, borderColor: '#f1f5f9',
    ...SHADOWS.medium
  },
  searchBarFocused: { borderColor: COLORS.primary, ...SHADOWS.light },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.black, fontWeight: '500' },
  searchClearBtn: { padding: 4 },
  searchFilterBtn: { padding: 6, backgroundColor: 'rgba(255, 149, 0, 0.1)', borderRadius: 8 },
  searchResultsHeader: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  searchCountText: { fontSize: 14, fontWeight: 'bold', color: COLORS.gray },
  noticeCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(135, 206, 235, 0.15)',
    margin: 16, borderRadius: 8, padding: 12, overflow: 'hidden',
  },
  noticeBorder: { width: 3, height: '100%', backgroundColor: COLORS.primary, position: 'absolute', left: 0, top: 0, bottom: 0, borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  noticeText: { fontSize: 12, color: COLORS.primaryDark, marginLeft: 8, flex: 1 },
  sectionSpacing: { marginTop: 20 },
  horizontalList: { paddingHorizontal: 16 },
  categoryGrid: { paddingHorizontal: 8 },
  productGrid: { paddingHorizontal: 10 },
  searchResults: { paddingHorizontal: 10, paddingTop: 10 },
  emptySearch: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyEmoji: { fontSize: 50, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  emptySubtext: { fontSize: 14, color: COLORS.gray, marginTop: 4 },
  footerSpace: { height: 80 },
  customCakeBanner: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  customCakeGradient: {
    padding: 20,
  },
  customCakeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  customCakeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  customCakeBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  customCakeTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 6,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  customCakeSubtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    marginBottom: 16,
    lineHeight: 17,
  },
  miniPriceTable: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 6,
    width: '95%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  miniPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceRowText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  priceRowVal: {
    color: COLORS.accent || '#fed387',
    fontSize: 12,
    fontWeight: 'bold',
  },
  designBtn: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 22,
    alignSelf: 'flex-start',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  designBtnText: {
    color: COLORS.primaryDark,
    fontWeight: 'bold',
    fontSize: 13,
  },
  customCakeEmoji: {
    fontSize: 75,
    opacity: 0.95,
    marginRight: -10,
  },
  footerContainer: {
    backgroundColor: COLORS.white,
    padding: 24,
    marginTop: 40,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: 3,
    borderColor: COLORS.primary,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  footerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  footerLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  footerBrand: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.black,
    letterSpacing: 0.5,
  },
  footerDesc: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 22,
    marginBottom: 24,
    fontStyle: 'italic',
  },
  socialContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  socialIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  footerBottom: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 16,
    alignItems: 'center',
  },
  footerCopyright: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  logoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoModalContent: {
    width: SCREEN_WIDTH * 0.85,
    height: SCREEN_WIDTH * 0.85,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  fullScreenLogo: {
    width: '100%',
    height: '100%',
  },
  closeLogoBtn: {
    position: 'absolute',
    top: -40,
    right: -10,
    padding: 10,
  },
});

export default HomeScreen;
