// src/screens/cart/CartScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../context/CartContext';
import COLORS from '../../constants/colors';
import { SIZES, SHADOWS } from '../../constants/theme';
import GlassCard from '../../components/GlassCard';

export default function CartScreen() {
  const navigation = useNavigation();
  const { 
    cartItems, 
    updateQuantity, 
    removeFromCart, 
    getCartTotal 
  } = useCart();

  const { subtotal, deliveryFee, total, itemCount } = getCartTotal();

  const formatPrice = (price) => `PKR ${Math.round(price).toLocaleString()}`;

  if (cartItems.length === 0) {
    return (
      <SafeAreaView style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>🛒</Text>
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <Text style={styles.emptySubtext}>Add some delicious cakes!</Text>
        <TouchableOpacity 
          style={styles.browseButton}
          onPress={() => navigation.navigate('ProductList', { category: null, title: 'All Products' })}
        >
          <Text style={styles.browseButtonText}>Browse Menu</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const renderItem = ({ item }) => {
    const multiplier = item.sizeMultiplier !== undefined ? item.sizeMultiplier : 1;
    const upcharge = item.sizeMultiplier !== undefined ? 0 : (item.customization?.sizeUpcharge || 0);
    const basePrice = (item.productPrice * multiplier) + upcharge;
    const itemFinalPrice = basePrice * (1 - (item.discount || 0)/100);
    const isCakeItem = item.isCake !== undefined 
      ? item.isCake 
      : (item.productName || '').toLowerCase().includes('cake') && !(item.productName || '').toLowerCase().includes('cupcake');
    
    return (
      <GlassCard style={styles.cartItemCard}>
        <TouchableOpacity style={styles.deleteButtonAbsolute} onPress={() => removeFromCart(item.cartItemId)}>
          <Ionicons name="close-circle" size={22} color={COLORS.gray} />
        </TouchableOpacity>

        <View style={styles.cardTopRow}>
          <TouchableOpacity 
            style={styles.itemLeft}
            onPress={() => navigation.navigate('ProductDetail', { editCartItem: item })}
          >
            {item.image ? (
              <Image 
                source={
                  item.image.startsWith('http') 
                    ? { uri: item.image } 
                    : item.image.includes('chocolate_truffle')
                      ? require('../../../assets/products/chocolate_truffle.png')
                      : item.image.includes('rose_velvet_cupcake')
                        ? require('../../../assets/products/rose_velvet_cupcake.png')
                        : item.image.includes('pink_donut')
                          ? require('../../../assets/products/pink_donut.png')
                          : item.image.includes('royal_wedding_cake')
                            ? require('../../../assets/products/royal_wedding_cake.png')
                            : { uri: item.image }
                } 
                style={styles.itemImage} 
              />
            ) : (
              <View style={styles.itemImagePlaceholder}>
                <Ionicons name="gift-outline" size={24} color={COLORS.gray} />
              </View>
            )}
          </TouchableOpacity>
          
          <View style={styles.itemCenter}>
            <TouchableOpacity onPress={() => navigation.navigate('ProductDetail', { editCartItem: item })}>
              <Text style={styles.itemName} numberOfLines={2}>{item.productName}</Text>
            </TouchableOpacity>
            <Text style={styles.itemCustomization}>
              {isCakeItem 
                ? `Weight: ${item.customization?.size || '1lb'}`
                : `Unit Price: Rs. ${item.productPrice?.toLocaleString()}`
              }
            </Text>
            {item.customization?.message ? (
              <Text style={styles.itemMessage} numberOfLines={1}>Msg: {item.customization.message}</Text>
            ) : null}
            <TouchableOpacity onPress={() => navigation.navigate('ProductDetail', { editCartItem: item })} style={{ marginTop: 4 }}>
              <Text style={{ fontSize: 11, color: COLORS.primary, fontWeight: 'bold' }}>✏️ Edit</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.cardBottomRow}>
          <Text style={styles.itemPrice}>{formatPrice(itemFinalPrice * item.quantity)}</Text>
          <View style={styles.quantityRow}>
            <TouchableOpacity 
              style={styles.qtyBtnMinus}
              onPress={() => updateQuantity(item.cartItemId, item.quantity - 1)}
            >
              <Ionicons name="remove" size={16} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.qtyNumber}>{item.quantity}</Text>
            <TouchableOpacity 
              style={styles.qtyBtnPlus}
              onPress={() => updateQuantity(item.cartItemId, item.quantity + 1)}
            >
              <Ionicons name="add" size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>
      </GlassCard>
    );
  };

  const renderFooter = () => (
    <View style={styles.footerContainer}>
      <GlassCard style={styles.priceCard}>
        <View style={styles.summaryHeader}>
          <Ionicons name="receipt-outline" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
          <Text style={styles.priceTitle}>Order Price</Text>
        </View>
        
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total Items</Text>
          <Text style={styles.summaryValue}>{itemCount}</Text>
        </View>

        <View style={styles.summaryDivider} />
        
        <View style={styles.summaryRow}>
          <Text style={styles.summaryTotalLabel}>Cart Total</Text>
          <Text style={styles.summaryTotalValue}>{formatPrice(subtotal)}</Text>
        </View>

        <View style={styles.infoBadge}>
          <Ionicons name="information-circle" size={16} color={COLORS.primary} style={{ marginRight: 6 }} />
          <Text style={styles.infoBadgeText}>Delivery fee calculated after checkout</Text>
        </View>
      </GlassCard>

      <View style={styles.policyCard}>
        <Text style={styles.policyText}>
          ⚠️ No Return Policy — All orders are final after confirmation. Please review before placing.
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.headerTitle}>My Cart</Text>
          <View style={styles.badgeContainer}>
            <Text style={styles.badgeText}>{itemCount}</Text>
          </View>
        </View>
        <Text style={styles.headerSubtitle}>Review your selected treats before checkout</Text>
      </View>

      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.cartItemId}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={renderFooter}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: SIZES.spacingSm }} />}
      />

      <View style={styles.bottomBar}>
        <TouchableOpacity 
          style={styles.checkoutButton}
          onPress={() => navigation.navigate('CheckoutScreen')}
        >
          <Text style={styles.checkoutButtonText}>
            Proceed to Checkout
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: SIZES.spacingMd,
  },
  emptyTitle: {
    fontSize: SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: SIZES.spacingXs,
  },
  emptySubtext: {
    fontSize: SIZES.md,
    color: COLORS.gray,
    marginBottom: SIZES.spacingXl,
  },
  browseButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.spacingXl,
    paddingVertical: SIZES.spacingMd,
    borderRadius: SIZES.radiusFull,
  },
  browseButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: SIZES.md,
  },
  header: {
    paddingHorizontal: SIZES.spacingLg,
    paddingBottom: SIZES.spacingMd,
    paddingTop: SIZES.spacingSm,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.black,
    letterSpacing: -0.5,
  },
  badgeContainer: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: SIZES.spacingSm,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.light,
  },
  badgeText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 4,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: SIZES.spacingMd,
    paddingBottom: 100, // leave space for bottom bar
  },
  cartItemCard: {
    padding: SIZES.spacingMd,
    marginBottom: SIZES.spacingMd,
    position: 'relative',
  },
  deleteButtonAbsolute: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    padding: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    paddingTop: 12,
  },
  itemLeft: {
    marginRight: SIZES.spacingMd,
  },
  itemImagePlaceholder: {
    width: 65,
    height: 65,
    backgroundColor: 'rgba(135, 206, 235, 0.1)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  itemImage: {
    width: 65,
    height: 65,
    borderRadius: 12,
  },
  itemCenter: {
    flex: 1,
    paddingRight: 20, // space for delete btn
  },
  itemName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 2,
    lineHeight: 20,
  },
  itemCustomization: {
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 2,
  },
  itemMessage: {
    fontSize: 11,
    color: COLORS.primaryDark,
    fontStyle: 'italic',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  qtyBtnMinus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(135, 206, 235, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyNumber: {
    minWidth: 32,
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 15,
  },
  qtyBtnPlus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerContainer: {
    marginTop: SIZES.spacingLg,
  },

  priceCard: {
    padding: SIZES.spacingLg,
    marginBottom: SIZES.spacingMd,
    borderRadius: 16,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  priceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    color: COLORS.gray,
    fontSize: 14,
    fontWeight: '500',
  },
  summaryValue: {
    color: COLORS.black,
    fontWeight: '600',
    fontSize: 15,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginVertical: 8,
  },
  summaryTotalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  summaryTotalValue: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(135, 206, 235, 0.1)',
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  infoBadgeText: {
    fontSize: 11,
    color: COLORS.primaryDark,
    fontWeight: '500',
  },
  discountValue: {
    color: COLORS.success,
    fontWeight: '500',
  },
  divider: {
    height: 2,
    backgroundColor: COLORS.lightGray,
    marginVertical: SIZES.spacingMd,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
  },
  taxText: {
    fontSize: 11,
    color: COLORS.gray,
    textAlign: 'right',
    marginTop: 4,
  },
  policyCard: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.3)',
    borderRadius: SIZES.radiusMd,
    padding: SIZES.spacingMd,
    marginBottom: SIZES.spacingXl,
  },
  policyText: {
    color: COLORS.error,
    fontSize: 12,
    lineHeight: 18,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    padding: SIZES.spacingMd,
    paddingBottom: 30, // for safe area
    ...SHADOWS.light,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  checkoutButton: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkoutButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
