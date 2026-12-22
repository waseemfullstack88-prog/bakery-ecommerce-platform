// src/screens/products/ProductDetailScreen.js
import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Dimensions, Share, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../constants/colors';
import { SIZES, SHADOWS } from '../../constants/theme';
import GlassCard from '../../components/GlassCard';
import { useCart } from '../../context/CartContext';
import { useRecentlyViewed } from '../../hooks/useRecentlyViewed';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import ReviewCard from '../../components/ReviewCard';
import ProductCard from '../../components/ProductCard';
import { getAllProducts } from '../../firebase/productService';
import Toast from 'react-native-toast-message';
import { useFavorites } from '../../context/FavoritesContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const isCake = (category) => {
  return (
    category &&
    category.toLowerCase().includes('cake') &&
    !category.toLowerCase().includes('cupcake') &&
    !category.toLowerCase().includes('cup')
  );
};

const getMultiplier = (size) => {
  if (!size) return 1;
  const parsed = parseFloat(size.replace(/[^0-9.]/g, ''));
  return isNaN(parsed) ? 1 : parsed;
};

const uriToBase64 = async (uri) => {
  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error converting URI to base64:', error);
    throw error;
  }
};


const THEME_COLORS = [
  { name: 'Pink', hex: '#F9A8D4' }, { name: 'Sky Blue', hex: '#87CEEB' }, { name: 'White', hex: '#FFFFFF' },
  { name: 'Gold', hex: '#FBBF24' }, { name: 'Red', hex: '#EF4444' }, { name: 'Purple', hex: '#A78BFA' }
];

export default function ProductDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { product: initialProduct, editCartItem } = route.params || {};
  const { addToCart, updateCartItem } = useCart();
  const { addToRecentlyViewed } = useRecentlyViewed();
  const { isFavorited, toggleFavorite } = useFavorites();

  const [product, setProduct] = useState(initialProduct);
  const [loadingProduct, setLoadingProduct] = useState(!initialProduct);
  const [enteredWeight, setEnteredWeight] = useState('1');
  const [cakeMessage, setCakeMessage] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [designImage, setDesignImage] = useState(null);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [quantity, setQuantity] = useState(1);
  
  const [productReviews, setProductReviews] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!product && editCartItem?.productId) {
        try {
          const docRef = doc(db, 'products', editCartItem.productId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProduct({ id: docSnap.id, ...docSnap.data() });
          }
        } catch (e) {
          console.error(e);
        } finally {
          setLoadingProduct(false);
        }
      }
    };
    fetchProduct();
  }, [editCartItem]);

  useEffect(() => {
    if (editCartItem) {
      const isItemCake = editCartItem.isCake;
      if (isItemCake) {
        const rawWeight = editCartItem.customization?.size || '1';
        setEnteredWeight(rawWeight.replace('lb', ''));
        setCakeMessage(editCartItem.customization?.message || '');
        setSpecialInstructions(editCartItem.customization?.specialInstructions || '');
        setDesignImage(editCartItem.customization?.designImageUrl || null);
      } else {
        setQuantity(editCartItem.quantity || 1);
      }
    }
  }, [editCartItem]);

  useEffect(() => {
    if (product) {
      addToRecentlyViewed(product);
      fetchReviews();
      fetchRelatedProducts();
    }
  }, [product?.id]);

  const fetchReviews = async () => {
    if (!product) return;
    try {
      const q = query(collection(db, 'reviews'), where('productId', '==', product.id), where('isApproved', '==', true));
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProductReviews(data.slice(0, 3));
    } catch (e) { console.error('Failed to load reviews', e); }
  };

  const fetchRelatedProducts = async () => {
    if (!product) return;
    try {
      const all = await getAllProducts();
      const related = all.filter(p => p.category === product.category && p.id !== product.id).slice(0, 5);
      setRelatedProducts(related);
    } catch (e) { console.error(e); }
  };

  if (loadingProduct || !product) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.white }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const isAvailable = product.stock > 0;
  const isItemCake = isCake(product.category);
  const multiplier = isItemCake ? (parseFloat(enteredWeight) || 0) : 1;
  const basePrice = product.price;
  const subtotal = basePrice * multiplier;
  const discountAmount = product.discount > 0 ? Math.round(subtotal * product.discount / 100) : 0;
  const unitTotalPrice = subtotal - discountAmount;
  const totalPrice = unitTotalPrice * (isItemCake ? 1 : quantity);

  const formatPrice = (amount) => amount === 0 ? 'Price on Request' : `PKR ${amount.toLocaleString()}`;

  const pickDesignImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.4 });
      if (!result.canceled) {
        const localUri = result.assets[0].uri;
        const base64 = await uriToBase64(localUri);
        setDesignImage(base64);
      }
    } catch (error) { Alert.alert('Error', 'Could not open image picker or process image'); }
  };

  const handlePreAdd = (action) => {
    const isItemCake = isCake(product.category);
    if (isItemCake) {
      const weightVal = parseFloat(enteredWeight);
      if (!enteredWeight || isNaN(weightVal) || weightVal <= 0) {
        Alert.alert('Required', 'Please enter a valid cake weight in pounds.');
        return;
      }
    }
    const qty = isItemCake ? 1 : quantity;
    const customization = { 
      size: isItemCake ? `${enteredWeight}lb` : '1pc', 
      message: isItemCake ? cakeMessage : '', 
      specialInstructions: isItemCake ? specialInstructions : '', 
      designImageUrl: isItemCake ? designImage : null 
    };

    if (action === 'update') {
      updateCartItem(editCartItem.cartItemId, customization, qty);
      navigation.goBack();
    } else {
      addToCart(product, customization, qty);
      if (action === 'buy') {
        navigation.navigate('CheckoutScreen');
      } else {
        Toast.show({
          type: 'success',
          text1: 'Added to Cart!',
          text2: `${product.name} is waiting for you.`,
          position: 'top',
          topOffset: 60
        });
      }
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${product.name} from Alizay Baking! PKR ${totalPrice.toLocaleString()}`,
      });
    } catch (error) { console.error('Share error', error); }
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(<Ionicons key={i} name={i <= Math.floor(rating) ? 'star' : i - 0.5 <= rating ? 'star-half' : 'star-outline'} size={16} color="#FBBF24" />);
    }
    return stars;
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.imageSection}>
          {product.image ? (
            <Image 
              source={
                product.image.startsWith('http') 
                  ? { uri: product.image } 
                  : product.image.includes('chocolate_truffle')
                    ? require('../../../assets/products/chocolate_truffle.png')
                    : product.image.includes('rose_velvet_cupcake')
                      ? require('../../../assets/products/rose_velvet_cupcake.png')
                      : product.image.includes('pink_donut')
                        ? require('../../../assets/products/pink_donut.png')
                        : product.image.includes('royal_wedding_cake')
                          ? require('../../../assets/products/royal_wedding_cake.png')
                          : { uri: product.image }
              } 
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <Ionicons name="gift-outline" size={80} color={COLORS.gray} />
          )}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.black} />
          </TouchableOpacity>
          <View style={styles.topRightBtns}>
            <TouchableOpacity style={styles.glassCircle} onPress={handleShare}>
              <Ionicons name="share-outline" size={20} color={COLORS.black} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.glassCircle} onPress={() => toggleFavorite(product.id)}>
              <Ionicons 
                name={isFavorited(product.id) ? "heart" : "heart-outline"} 
                size={20} 
                color={COLORS.error} 
              />
            </TouchableOpacity>
          </View>
          {product.discount > 0 && (
            <View style={styles.discountTag}>
              <Text style={styles.discountTagText}>{product.discount}% OFF</Text>
            </View>
          )}
        </View>

        <GlassCard style={styles.infoCard}>
          <Text style={styles.productName}>{product.name}</Text>
          {isCake(product.category) && (
            <Text style={{ fontSize: 15, color: COLORS.primary, fontWeight: '700', marginBottom: 8 }}>
              PKR {product.price?.toLocaleString()} / lb
            </Text>
          )}
          <View style={styles.ratingRow}>
            <View style={styles.starsRow}>{renderStars(product.rating)}</View>
            <Text style={styles.ratingText}>{product.rating} ({product.reviewCount} reviews)</Text>
          </View>
          <View style={styles.priceRow}>
            {product.discount > 0 && <Text style={styles.originalPrice}>{formatPrice(subtotal)}</Text>}
            <Text style={styles.currentPrice}>{formatPrice(totalPrice)}</Text>
            {product.discount > 0 && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountBadgeText}>{product.discount}% OFF</Text>
              </View>
            )}
          </View>
          <View style={styles.availRow}>
            <Ionicons name={isAvailable ? 'checkmark-circle' : 'close-circle'} size={16} color={isAvailable ? COLORS.success : COLORS.error} />
            <Text style={[styles.availText, { color: isAvailable ? COLORS.success : COLORS.error }]}>
              {isAvailable ? 'In Stock' : 'Out of Stock'}
            </Text>
          </View>
          {product.description && product.description.trim() !== '' && (
            <>
              <Text style={styles.description} numberOfLines={showFullDesc ? undefined : 3}>{product.description}</Text>
              <TouchableOpacity onPress={() => setShowFullDesc(!showFullDesc)}>
                <Text style={styles.readMore}>{showFullDesc ? 'Show less' : 'Read more'}</Text>
              </TouchableOpacity>
            </>
          )}
        </GlassCard>

        {isAvailable && isCake(product.category) && !product.name?.toLowerCase().includes('graduation') && (
          <GlassCard style={styles.customCard}>
            <Text style={styles.sectionTitle}>Customize Your Cake</Text>

            <Text style={styles.label}>Select Weight (pounds) *</Text>
            <TextInput 
              style={styles.weightInput} 
              keyboardType="decimal-pad" 
              placeholder="e.g. 1.5, 2, 3.5" 
              placeholderTextColor={COLORS.gray} 
              value={enteredWeight} 
              onChangeText={text => {
                let cleaned = text.replace(/[^0-9.]/g, '');
                const parts = cleaned.split('.');
                if (parts.length > 2) {
                  cleaned = parts[0] + '.' + parts.slice(1).join('');
                }
                setEnteredWeight(cleaned);
              }} 
            />

            <Text style={styles.label}>Message on Cake (optional)</Text>
            <View style={styles.messageInputWrapper}>
              <TextInput style={styles.messageInput} placeholder="e.g. Happy Birthday Sarah!" placeholderTextColor={COLORS.gray} value={cakeMessage} onChangeText={text => setCakeMessage(text.slice(0, 50))} maxLength={50} />
              <Text style={styles.charCount}>{cakeMessage.length}/50</Text>
            </View>

            <Text style={styles.label}>Special Instructions (optional)</Text>
            <TextInput style={styles.textArea} placeholder="Any special requests for our baker..." placeholderTextColor={COLORS.gray} multiline numberOfLines={3} textAlignVertical="top" value={specialInstructions} onChangeText={setSpecialInstructions} />

            <Text style={styles.label}>Upload Design Reference</Text>
            {designImage ? (
              <View style={styles.uploadedImageBox}>
                <View style={styles.uploadedPreview}>
                  <Ionicons name="image" size={30} color={COLORS.primary} />
                  <Text style={styles.uploadedText}>Image selected</Text>
                </View>
                <TouchableOpacity onPress={() => setDesignImage(null)}><Ionicons name="close-circle" size={24} color={COLORS.error} /></TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadBox} onPress={pickDesignImage}>
                <Ionicons name="cloud-upload-outline" size={28} color={COLORS.primary} />
                <Text style={styles.uploadText}>Upload Design Reference</Text>
              </TouchableOpacity>
            )}
          </GlassCard>
        )}

        {isAvailable && !isCake(product.category) && (
          <GlassCard style={styles.quantityCard}>
            <Text style={styles.sectionTitle}>Select Quantity</Text>
            <View style={styles.quantityStepperRow}>
              <TouchableOpacity 
                style={styles.stepperBtn} 
                onPress={() => setQuantity(prev => Math.max(1, prev - 1))}
              >
                <Ionicons name="remove" size={20} color={COLORS.primary} />
              </TouchableOpacity>
              <Text style={styles.quantityText}>{quantity}</Text>
              <TouchableOpacity 
                style={styles.stepperBtn} 
                onPress={() => setQuantity(prev => prev + 1)}
              >
                <Ionicons name="add" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          </GlassCard>
        )}

        <GlassCard style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {isCake(product.category) ? 'Price per pound' : 'Unit Price'}
            </Text>
            <Text style={styles.summaryValue}>
              {formatPrice(basePrice)}{isCake(product.category) ? ' / lb' : ''}
            </Text>
          </View>
          {isCake(product.category) && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Selected Weight</Text>
              <Text style={styles.summaryValue}>{enteredWeight ? `${enteredWeight} lb` : '—'}</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Quantity</Text>
            <Text style={styles.summaryValue}>{isCake(product.category) ? 1 : quantity}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatPrice(subtotal * (isCake(product.category) ? 1 : quantity))}</Text>
          </View>
          {discountAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Discount ({product.discount}%)</Text>
              <Text style={[styles.summaryValue, { color: COLORS.error }]}>-{formatPrice(discountAmount * (isCake(product.category) ? 1 : quantity))}</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatPrice(totalPrice)}</Text>
          </View>
        </GlassCard>

        {productReviews.length > 0 && (
          <View style={styles.sectionSpacing}>
            <Text style={[styles.sectionTitle, { marginLeft: 16 }]}>Customer Reviews</Text>
            {productReviews.map(review => (
              <View key={review.id} style={{ marginHorizontal: 16 }}><ReviewCard review={review} /></View>
            ))}
            <TouchableOpacity><Text style={styles.seeAllReviews}>See all reviews</Text></TouchableOpacity>
          </View>
        )}

        {relatedProducts.length > 0 && (
          <View style={styles.sectionSpacing}>
            <Text style={[styles.sectionTitle, { marginLeft: 16 }]}>You Might Also Like</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
              {relatedProducts.map(p => (
                <ProductCard key={p.id} product={p} onPress={() => navigation.push('ProductDetail', { product: p })} onAddToCart={() => navigation.push('ProductDetail', { product: p })} />
              ))}
            </ScrollView>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.chatIconBtn} onPress={() => navigation.navigate('MessageScreen', { productInfo: { id: product.id, name: product.name, price: totalPrice } })}>
          <Ionicons name="chatbubble-ellipses-outline" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        {editCartItem ? (
          <TouchableOpacity style={[styles.buyBtn, !isAvailable && { backgroundColor: COLORS.gray }]} onPress={() => handlePreAdd('update')} disabled={!isAvailable}>
            <Ionicons name="refresh" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.buyBtnText}>UPDATE CART</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity style={[styles.cartBtnSecondary, !isAvailable && { backgroundColor: COLORS.lightGray }]} onPress={() => handlePreAdd('cart')} disabled={!isAvailable}>
              <Ionicons name="cart-outline" size={20} color={!isAvailable ? COLORS.gray : COLORS.primaryDark} style={{ marginRight: 6 }} />
              <Text style={[styles.cartBtnTextSecondary, !isAvailable && { color: COLORS.gray }]}>ADD</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.buyBtn, !isAvailable && { backgroundColor: COLORS.gray }]} onPress={() => handlePreAdd('buy')} disabled={!isAvailable}>
              <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.buyBtnText}>BUY NOW</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  imageSection: { height: 280, backgroundColor: '#E8F4FD', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  image: { width: '100%', height: '100%' },
  backBtn: { position: 'absolute', top: 50, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.cardBg, alignItems: 'center', justifyContent: 'center', ...SHADOWS.light },
  topRightBtns: { position: 'absolute', top: 50, right: 16, gap: 10 },
  glassCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.cardBg, alignItems: 'center', justifyContent: 'center', marginBottom: 8, ...SHADOWS.light },
  discountTag: { position: 'absolute', bottom: 16, right: 16, backgroundColor: COLORS.error, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  discountTagText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },
  infoCard: { margin: 16, padding: 20 },
  productName: { fontSize: 22, fontWeight: 'bold', color: COLORS.black, marginBottom: 8 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  starsRow: { flexDirection: 'row', gap: 2 },
  ratingText: { fontSize: 13, color: COLORS.gray },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  originalPrice: { fontSize: 16, color: COLORS.gray, textDecorationLine: 'line-through' },
  currentPrice: { fontSize: 24, fontWeight: 'bold', color: COLORS.primary },
  discountBadge: { backgroundColor: COLORS.error, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  discountBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: 'bold' },
  availRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  availText: { fontSize: 13, fontWeight: '600' },
  description: { fontSize: 14, color: COLORS.gray, lineHeight: 21 },
  readMore: { color: COLORS.primary, fontWeight: '600', fontSize: 13, marginTop: 4 },
  customCard: { marginHorizontal: 16, marginBottom: 16, padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.black, marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '700', color: COLORS.black, marginBottom: 8, marginTop: 14 },
  messageInputWrapper: { position: 'relative' },
  messageInput: { backgroundColor: COLORS.lightGray, borderRadius: 12, padding: 14, fontSize: 14, color: COLORS.black, borderWidth: 1, borderColor: 'transparent' },
  charCount: { position: 'absolute', right: 14, bottom: 14, fontSize: 11, color: COLORS.gray },
  textArea: { backgroundColor: COLORS.lightGray, borderRadius: 12, padding: 14, fontSize: 14, color: COLORS.black, minHeight: 80, borderWidth: 1, borderColor: 'transparent' },
  uploadBox: { borderWidth: 1.5, borderColor: COLORS.primary, borderStyle: 'dashed', borderRadius: 12, padding: 20, alignItems: 'center', backgroundColor: 'rgba(135, 206, 235, 0.05)' },
  weightInput: { backgroundColor: COLORS.lightGray, borderRadius: 12, padding: 14, fontSize: 14, color: COLORS.black, borderWidth: 1, borderColor: COLORS.lightGray },
  uploadText: { color: COLORS.primary, fontWeight: '600', marginTop: 6 },
  uploadedImageBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.lightGray, borderRadius: 12, padding: 14 },
  uploadedPreview: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  uploadedText: { color: COLORS.success, fontWeight: '600' },
  summaryCard: { marginHorizontal: 16, marginBottom: 16, padding: 20 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontSize: 14, color: COLORS.gray },
  summaryValue: { fontSize: 14, fontWeight: '600', color: COLORS.black },
  divider: { height: 1, backgroundColor: COLORS.lightGray, marginVertical: 10 },
  totalLabel: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  totalValue: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  sectionSpacing: { marginTop: 8, marginBottom: 24 },
  seeAllReviews: { color: COLORS.gray, textAlign: 'center', marginTop: 8, fontWeight: '500' },
  bottomBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: '#f1f5f9', gap: 12 },
  chatIconBtn: { width: 54, height: 54, borderRadius: 16, backgroundColor: 'rgba(135, 206, 235, 0.1)', borderWidth: 1, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  cartBtnSecondary: { flex: 0.8, height: 54, flexDirection: 'row', borderRadius: 16, backgroundColor: 'rgba(135, 206, 235, 0.1)', borderWidth: 1, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  cartBtnTextSecondary: { color: COLORS.primaryDark, fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  buyBtn: { flex: 1.2, height: 54, flexDirection: 'row', borderRadius: 16, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', ...SHADOWS.medium },
  buyBtnText: { color: COLORS.white, fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  quantityCard: { marginHorizontal: 16, marginBottom: 16, padding: 20 },
  quantityStepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginTop: 10 },
  stepperBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.white },
  quantityText: { fontSize: 22, fontWeight: 'bold', color: COLORS.black, minWidth: 40, textAlign: 'center' },
});
