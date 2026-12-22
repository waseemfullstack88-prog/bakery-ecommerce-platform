// src/screens/account/OrderHistoryScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../../context/AuthContext';
import { useCart } from '../../../context/CartContext';
import { subscribeToUserOrders } from '../../../firebase/orderService';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../../firebase/config';
import { addReview } from '../../../firebase/productService';
import COLORS from '../../../constants/colors';
import { SIZES } from '../../../constants/theme';
import GlassCard from '../../../components/GlassCard';
import EmptyState from '../../../components/EmptyState';
import AddReviewModal from '../../../components/AddReviewModal';
import { OrderCardSkeleton } from '../../../components/SkeletonLoader';
import { Ionicons } from '@expo/vector-icons';

const FILTERS = ['All', 'Active', 'Delivered', 'Cancelled'];
const ACTIVE_STATUSES = ['placed', 'confirmed', 'baking', 'decorating', 'out_for_delivery'];

export default function OrderHistoryScreen() {
  const navigation = useNavigation();
  const { currentUser } = useAuth();
  const { addToCart } = useCart();
  
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');

  const [ratingOrder, setRatingOrder] = useState(null);

  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [detailsOrder, setDetailsOrder] = useState(null);

  useEffect(() => {
    if (!currentUser || currentUser.uid === 'guest') {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);

    let ordersList = [];
    let customList = [];

    const handleUpdate = () => {
      const merged = [
        ...ordersList,
        ...customList.filter(c => c.status !== 'confirmed')
      ];
      merged.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB - dateA;
      });
      setOrders(merged);
      setIsLoading(false);
    };

    const unsubOrders = subscribeToUserOrders(currentUser.uid, (data) => {
      ordersList = data.map(o => ({ ...o, isStandardOrder: true }));
      handleUpdate();
    });

    const customOrdersQuery = query(
      collection(db, 'customOrders'),
      where('userId', '==', currentUser.uid)
    );
    const unsubCustom = onSnapshot(customOrdersQuery, (snapshot) => {
      customList = snapshot.docs.map(doc => ({
        id: doc.id,
        isCustomRequest: true,
        ...doc.data()
      }));
      handleUpdate();
    }, (error) => {
      console.error("Error listening to custom orders:", error);
    });

    return () => {
      unsubOrders();
      unsubCustom();
    };
  }, [currentUser]);

  const handleReorder = (order) => {
    order.products.forEach(item => {
      addToCart(
        { id: item.productId, name: item.productName, price: item.originalPrice, discount: item.discount, images: [item.image] },
        item.customization
      );
    });
    Toast.show({ type: 'success', text1: 'Items added to cart!' });
    navigation.navigate('MainTabs', { screen: 'CartTab' });
  };

  const handleAddReview = async (reviewData) => {
    const enhancedReviewData = {
      ...reviewData,
      userId: currentUser.uid,
      orderId: ratingOrder?.id || '',
      productId: ratingOrder?.products?.[0]?.productId || 'general',
    };
    
    const result = await addReview(enhancedReviewData);
    if (result.success) {
      Alert.alert('Success', 'Your review has been submitted and is pending approval from the admin. Thank you!');
      setRatingOrder(null);
    } else {
      Alert.alert('Error', 'Failed to submit review. Please try again.');
    }
  };

  const filteredOrders = orders.filter(o => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Active') {
      if (o.isCustomRequest) return ['pending_review', 'under_discussion', 'quote_sent'].includes(o.status);
      return ACTIVE_STATUSES.includes(o.status);
    }
    if (activeFilter === 'Delivered') {
      if (o.isCustomRequest) return false;
      return o.status === 'delivered';
    }
    if (activeFilter === 'Cancelled') {
      return o.status === 'cancelled' || o.status === 'rejected';
    }
    return true;
  });

  const getStatusColor = (status) => {
    if (status === 'delivered') return COLORS.primary;
    if (status === 'cancelled' || status === 'rejected') return COLORS.error;
    if (status === 'confirmed') return COLORS.primaryDark;
    return '#FF9500'; 
  };

  const renderItem = ({ item }) => {
    if (item.isCustomRequest) {
      const getCustomStatusLabel = (status) => {
        if (status === 'pending_review') return 'REQUEST SUBMITTED';
        if (status === 'under_discussion') return 'UNDER DISCUSSION';
        if (status === 'quote_sent') return 'QUOTATION SENT';
        return status.toUpperCase();
      };

      const getCustomStatusColor = (status) => {
        if (status === 'quote_sent') return COLORS.primary;
        if (status === 'under_discussion') return '#FF9500';
        return COLORS.gray;
      };

      const requestDate = item.createdAt ? (item.createdAt.toDate ? item.createdAt.toDate().toLocaleDateString() : new Date(item.createdAt).toLocaleDateString()) : 'N/A';

      return (
        <GlassCard style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.orderId}>Request #{item.id.slice(0, 8).toUpperCase()}</Text>
            <Text style={styles.date}>{requestDate}</Text>
          </View>
          <Text style={styles.itemsSummary}>Custom Cake: {item.weight} • {item.flavor} ({item.shape})</Text>
          <Text style={{ fontSize: 12, color: COLORS.gray, marginBottom: 8 }}>
            Details: {item.layers} • {item.frosting} • {item.decoration}
          </Text>

          <View style={styles.statusRow}>
            <View style={[styles.statusBadge, { backgroundColor: getCustomStatusColor(item.status) }]}>
              <Text style={styles.statusBadgeText}>{getCustomStatusLabel(item.status)}</Text>
            </View>
            {item.quotePrice > 0 ? (
              <Text style={styles.totalPrice}>Quote: PKR {Math.round(item.quotePrice).toLocaleString()}</Text>
            ) : (
              <Text style={[styles.totalPrice, { color: COLORS.gray, fontSize: 13, fontWeight: '500' }]}>Awaiting Quote</Text>
            )}
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity 
              style={[styles.secondaryBtn, { marginRight: 8 }]}
              onPress={() => { setDetailsOrder(item); setDetailsModalVisible(true); }}
            >
              <Text style={styles.secondaryBtnText}>Detail</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => navigation.navigate('MessageScreen')}
            >
              <Text style={styles.secondaryBtnText}>Chat with Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, { marginLeft: 8 }]}
              onPress={() => navigation.navigate('OrderTrackingScreen', { orderId: item.id, isCustomRequest: true })}
            >
              <Text style={styles.primaryBtnText}>Track Request</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>
      );
    }

    const isActive = ACTIVE_STATUSES.includes(item.status);
    const isDelivered = item.status === 'delivered';
    const isCancelled = item.status === 'cancelled' || item.status === 'rejected';
    
    const itemsSummary = item.products ? item.products.map(p => `${p.productName} x${p.quantity}`).join(', ') : '';

    return (
      <GlassCard style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.orderId}>#{item.id.slice(0,8).toUpperCase()}</Text>
          <Text style={styles.date}>{item.deliveryDate}</Text>
        </View>
        <Text style={styles.itemsSummary} numberOfLines={1}>{itemsSummary}</Text>
        <Text style={{ fontSize: 12, color: COLORS.primaryDark, fontWeight: '600', marginBottom: 8 }}>
          {item.fulfillmentType === 'pickup' ? 'Bakery Pickup' : 'Home Delivery'}
        </Text>
        
        <View style={styles.statusRow}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.statusBadgeText}>{item.status.replace('_', ' ').toUpperCase()}</Text>
          </View>
          <Text style={styles.totalPrice}>PKR {Math.round(item.totalAmount).toLocaleString()}</Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity 
            style={[styles.secondaryBtn, { marginRight: 8 }]}
            onPress={() => { setDetailsOrder(item); setDetailsModalVisible(true); }}
          >
            <Text style={styles.secondaryBtnText}>Detail</Text>
          </TouchableOpacity>

          {isActive && (
            <TouchableOpacity 
              style={styles.primaryBtn}
              onPress={() => navigation.navigate('OrderTrackingScreen', { orderId: item.id })}
            >
              <Text style={styles.primaryBtnText}>Track Order</Text>
            </TouchableOpacity>
          )}

          {(isDelivered || isCancelled) && (
            <TouchableOpacity 
              style={styles.secondaryBtn}
              onPress={() => handleReorder(item)}
            >
              <Text style={styles.secondaryBtnText}>Reorder</Text>
            </TouchableOpacity>
          )}

          {isDelivered && (
            <TouchableOpacity 
              style={[styles.secondaryBtn, { marginLeft: 8 }]}
              onPress={() => { setRatingOrder(item); }}
            >
              <Text style={styles.secondaryBtnText}>Rate</Text>
            </TouchableOpacity>
          )}
        </View>
      </GlassCard>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {FILTERS.map(filter => (
            <TouchableOpacity 
              key={filter} 
              style={[styles.filterPill, activeFilter === filter && styles.filterPillActive]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.listContent}>
          <OrderCardSkeleton />
          <OrderCardSkeleton />
          <OrderCardSkeleton />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState 
              image={
                activeFilter === 'Cancelled' ? require('../../../../assets/categories/tasty_brownie.png') :
                activeFilter === 'Delivered' ? require('../../../../assets/categories/custom_cake.png') :
                activeFilter === 'Active' ? require('../../../../assets/categories/baby_cake.png') :
                require('../../../../assets/categories/vanilla_cake.png')
              }
              title={
                activeFilter === 'Cancelled' ? "All Clear!" :
                activeFilter === 'All' ? "No orders yet" :
                `No ${activeFilter.toLowerCase()} orders`
              }
              subtitle={
                activeFilter === 'Cancelled' ? "Great news! You don't have any cancelled orders." :
                activeFilter === 'Delivered' ? "You don't have any delivered orders yet." :
                activeFilter === 'Active' ? "You have no active orders right now." :
                "Start exploring our menu to place your first order!"
              }
              buttonLabel="Browse Menu"
              onButtonPress={() => navigation.navigate('ProductList', { title: 'All Products' })}
            />
          }
        />
      )}

      <AddReviewModal
        visible={!!ratingOrder}
        onClose={() => setRatingOrder(null)}
        onSubmit={handleAddReview}
      />

      {/* DETAILS MODAL */}
      <Modal visible={detailsModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Details</Text>
              <TouchableOpacity onPress={() => setDetailsModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.gray} />
              </TouchableOpacity>
            </View>

            {detailsOrder && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 8 }}>Order ID: #{detailsOrder.id.slice(0, 8).toUpperCase()}</Text>
                <Text style={{ color: COLORS.gray, marginBottom: 16 }}>Status: {detailsOrder.status.replace('_', ' ').toUpperCase()}</Text>

                <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 8 }}>Items:</Text>
                {detailsOrder.isCustomRequest ? (
                   <View style={{ marginBottom: 16 }}>
                      <Text style={{ color: COLORS.primaryDark }}>Custom Cake: {detailsOrder.weight} • {detailsOrder.flavor} ({detailsOrder.shape})</Text>
                      <Text style={{ color: COLORS.gray, fontSize: 13 }}>Details: {detailsOrder.layers} • {detailsOrder.frosting} • {detailsOrder.decoration}</Text>
                   </View>
                ) : (
                   detailsOrder.products?.map((p, index) => (
                    <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ flex: 1, color: COLORS.primaryDark }}>{p.productName} (x{p.quantity})</Text>
                      <Text style={{ color: COLORS.primaryDark, fontWeight: 'bold' }}>PKR {Math.round(p.discountedPrice || p.originalPrice || 0) * p.quantity}</Text>
                    </View>
                   ))
                )}
                
                <View style={{ height: 1, backgroundColor: COLORS.lightGray, marginVertical: 16 }} />
                
                <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 8 }}>Delivery Information:</Text>
                <Text style={{ color: COLORS.gray, marginBottom: 4 }}>Type: {detailsOrder.fulfillmentType === 'pickup' ? 'Bakery Pickup' : 'Home Delivery'}</Text>
                {detailsOrder.deliveryAddress ? (
                  <Text style={{ color: COLORS.gray, marginBottom: 4 }}>Address: {detailsOrder.deliveryAddress}</Text>
                ) : null}
                <Text style={{ color: COLORS.gray, marginBottom: 4 }}>Time: {detailsOrder.deliveryDate} {detailsOrder.deliveryTime}</Text>
                
                {detailsOrder.specialInstructions ? (
                  <Text style={{ color: COLORS.gray, marginTop: 8, fontStyle: 'italic' }}>Note: "{detailsOrder.specialInstructions}"</Text>
                ) : null}
                
                <View style={{ height: 1, backgroundColor: COLORS.lightGray, marginVertical: 16 }} />
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 }}>
                  <Text style={{ fontWeight: 'bold', fontSize: 18 }}>Total Amount:</Text>
                  <Text style={{ fontWeight: 'bold', fontSize: 18, color: COLORS.primaryDark }}>PKR {Math.round(detailsOrder.totalAmount || detailsOrder.quotePrice || 0).toLocaleString()}</Text>
                </View>

              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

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
  backIcon: { fontSize: 24, color: COLORS.primaryDark },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primaryDark },
  filterContainer: { paddingVertical: SIZES.spacingSm, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  filterScroll: { paddingHorizontal: SIZES.spacingMd },
  filterPill: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: COLORS.lightGray, marginRight: SIZES.spacingSm,
  },
  filterPillActive: { backgroundColor: COLORS.primary },
  filterText: { color: COLORS.gray, fontWeight: '500', fontSize: 14 },
  filterTextActive: { color: COLORS.white, fontWeight: 'bold' },
  listContent: { padding: SIZES.spacingMd, paddingBottom: SIZES.spacingXl },
  card: { padding: SIZES.spacingLg, marginBottom: SIZES.spacingMd },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  orderId: { fontSize: 15, fontWeight: 'bold', color: COLORS.primaryDark },
  date: { fontSize: 12, color: COLORS.gray },
  itemsSummary: { fontSize: 13, color: COLORS.gray, marginBottom: 12 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: 'bold' },
  totalPrice: { fontSize: 16, fontWeight: 'bold', color: COLORS.primaryDark },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  primaryBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  primaryBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  secondaryBtn: { backgroundColor: 'transparent', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: COLORS.primary },
  secondaryBtnText: { color: COLORS.primaryDark, fontWeight: 'bold', fontSize: 13 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SIZES.spacingLg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SIZES.spacingLg },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primaryDark },
  modalClose: { fontSize: 20, color: COLORS.gray, padding: 4 },
  starsRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: SIZES.spacingLg },
  starIcon: { fontSize: 40, marginHorizontal: 4 },
  reviewInput: { borderWidth: 1, borderColor: COLORS.lightGray, borderRadius: SIZES.radiusMd, padding: SIZES.spacingMd, height: 100, marginBottom: SIZES.spacingLg, fontSize: 15 },
  submitBtn: { backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: SIZES.radiusLg, alignItems: 'center' },
  submitBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
});
