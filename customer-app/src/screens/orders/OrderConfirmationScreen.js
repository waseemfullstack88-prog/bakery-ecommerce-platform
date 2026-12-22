// src/screens/orders/OrderConfirmationScreen.js
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCart } from '../../context/CartContext';
import { PAYMENT_METHODS } from '../../constants/orderConstants';
import COLORS from '../../constants/colors';
import { SIZES, SHADOWS } from '../../constants/theme';
import GlassCard from '../../components/GlassCard';

export default function OrderConfirmationScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { orderId, orderData } = route.params || {};
  const { clearCart } = useCart();
  
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const isNavigatingAway = useRef(false);

  useEffect(() => {
    // Clear cart only on successful placement viewing confirmation
    clearCart();

    // Prevent back navigation
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (isNavigatingAway.current) {
        return;
      }
      // Prevent all back actions from this screen
      e.preventDefault();
    });

    // Animate cake
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.2,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1.0,
        friction: 4,
        useNativeDriver: true,
      })
    ]).start();

    return unsubscribe;
  }, []);

  const getPaymentLabel = (key) => {
    const method = PAYMENT_METHODS.find(m => m.key === key);
    return method ? method.label : key;
  };

  const handleBackToHome = () => {
    isNavigatingAway.current = true;
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }], // Assuming 'Home' is the BottomTabNavigator or main screen
    });
  };

  if (!orderData) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Error loading order confirmation.</Text>
        <TouchableOpacity onPress={handleBackToHome}>
          <Text style={styles.linkText}>Return to Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* ANIMATION AREA */}
        <View style={styles.animationArea}>
          <Animated.Image 
            source={require('../../../assets/logo.png')}
            style={[styles.cakeImage, { transform: [{ scale: scaleAnim }] }]}
            resizeMode="contain"
          />
          <Text style={styles.successTitle}>Order Confirmed! 🎉</Text>
          <Text style={styles.successSubtext}>Thank you for your order!</Text>
          <View style={styles.thinDivider} />
        </View>

        {/* ORDER DETAILS CARD */}
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Order Details</Text>
          
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Order ID</Text>
            <Text style={styles.orderIdText}>#{orderId ? orderId.slice(0,8).toUpperCase() : 'N/A'}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Date</Text>
            <Text style={styles.rowValue}>{new Date().toLocaleDateString()}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Fulfillment</Text>
            <Text style={styles.rowValue}>{orderData.fulfillmentType === 'pickup' ? 'Bakery Pickup' : 'Home Delivery'}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.rowLabel}>{orderData.fulfillmentType === 'pickup' ? 'Pickup Time' : 'Delivery Time'}</Text>
            <Text style={styles.rowValue}>{orderData.deliveryDate} • {orderData.deliveryTime}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Payment</Text>
            <Text style={styles.rowValue}>{getPaymentLabel(orderData.paymentMethod)}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Items</Text>
            <Text style={styles.rowValue}>{orderData.products.length} item(s)</Text>
          </View>
          
          <View style={styles.thickDivider} />
          
          <View style={styles.row}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>PKR {Math.round(orderData.totalAmount).toLocaleString()}</Text>
          </View>
        </GlassCard>

        {/* ITEMS SUMMARY */}
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Your Items</Text>
          {orderData.products.map((item, index) => {
            const multiplier = item.sizeMultiplier !== undefined ? item.sizeMultiplier : 1;
            const upcharge = item.sizeMultiplier !== undefined ? 0 : (item.customization?.sizeUpcharge || 0);
            const basePrice = (item.productPrice * multiplier) + upcharge;
            const itemFinalPrice = basePrice * (1 - (item.discount || 0)/100);
            const rowTotal = itemFinalPrice * item.quantity;
            const isCakeItem = item.isCake !== undefined 
              ? item.isCake 
              : (item.productName || '').toLowerCase().includes('cake') && !(item.productName || '').toLowerCase().includes('cupcake');
            
            return (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.quantity}x {item.productName}</Text>
                  <Text style={styles.itemDetail}>
                    {isCakeItem 
                      ? `Weight: ${item.customization?.size || '1lb'} (PKR ${item.productPrice?.toLocaleString()}/lb)`
                      : `Unit Price: PKR ${item.productPrice?.toLocaleString()}`
                    }
                  </Text>
                </View>
                <Text style={styles.itemPrice}>
                  PKR {Math.round(rowTotal).toLocaleString()}
                </Text>
              </View>
            );
          })}
        </GlassCard>

        {/* FULFILLMENT ADDRESS */}
        <GlassCard style={styles.card}>
          <View style={styles.addressRow}>
            <View style={styles.addressInfo}>
              <Text style={styles.cardTitle}>{orderData.fulfillmentType === 'pickup' ? 'Bakery Pickup' : 'Delivery Address'}</Text>
              {orderData.fulfillmentType !== 'pickup' ? (
                <>
                  <Text style={styles.addressText}>{orderData.deliveryAddress}</Text>
                  <Text style={styles.addressCity}>{orderData.deliveryCity}</Text>
                </>
              ) : (
                <Text style={styles.addressText}>Please collect your order at our bakery address.</Text>
              )}
              <Text style={styles.addressPhone}>Contact Phone: {orderData.userPhone}</Text>
            </View>
          </View>
        </GlassCard>

        {/* IMPORTANT NOTICE */}
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>⚠️ No Return Policy</Text>
          <Text style={styles.noticeText}>
            All orders are final after confirmation. If you have concerns, contact us via chat.
          </Text>
        </View>

        {/* ACTION BUTTONS */}
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => {
            isNavigatingAway.current = true;
            navigation.navigate('OrderTrackingScreen', { orderId });
          }}
        >
          <Text style={styles.primaryButtonText}>TRACK MY ORDER</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => {
            isNavigatingAway.current = true;
            navigation.navigate('MessageScreen');
          }}
        >
          <Text style={styles.secondaryButtonText}>CHAT WITH ADMIN</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkButton} onPress={handleBackToHome}>
          <Text style={[styles.linkText, { fontWeight: 'bold' }]}>BACK TO HOME</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    padding: SIZES.spacingLg,
    paddingBottom: 40,
  },
  animationArea: {
    alignItems: 'center',
    marginTop: SIZES.spacingLg,
    marginBottom: SIZES.spacingLg,
  },
  cakeImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: SIZES.spacingMd,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 4,
  },
  successSubtext: {
    fontSize: 18,
    color: COLORS.gray,
    marginBottom: SIZES.spacingLg,
  },
  thinDivider: {
    height: 1,
    backgroundColor: COLORS.primary,
    width: '60%',
    opacity: 0.3,
  },
  card: {
    padding: SIZES.spacingLg,
    marginBottom: SIZES.spacingMd,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: SIZES.spacingMd,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.spacingSm,
  },
  rowLabel: {
    color: COLORS.gray,
    fontSize: 14,
  },
  rowValue: {
    color: COLORS.black,
    fontSize: 14,
    fontWeight: '500',
  },
  orderIdText: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: 'bold',
  },
  thickDivider: {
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
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.spacingMd,
  },
  itemInfo: {
    flex: 1,
    paddingRight: SIZES.spacingMd,
  },
  itemName: {
    fontSize: 14,
    color: COLORS.black,
    fontWeight: '500',
    marginBottom: 4,
  },
  itemDetail: {
    fontSize: 12,
    color: COLORS.gray,
  },
  itemPrice: {
    fontSize: 14,
    color: COLORS.black,
    fontWeight: 'bold',
  },
  addressRow: {
    flexDirection: 'row',
  },
  addressIcon: {
    fontSize: 24,
    marginRight: SIZES.spacingMd,
  },
  addressInfo: {
    flex: 1,
  },
  addressText: {
    fontSize: 14,
    color: COLORS.black,
    marginBottom: 4,
  },
  addressCity: {
    fontSize: 14,
    color: COLORS.black,
    marginBottom: 4,
  },
  addressPhone: {
    fontSize: 14,
    color: COLORS.gray,
  },
  noticeCard: {
    backgroundColor: 'rgba(255, 59, 48, 0.05)',
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.spacingMd,
    marginBottom: SIZES.spacingXl,
  },
  noticeTitle: {
    color: COLORS.error,
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 4,
  },
  noticeText: {
    color: COLORS.error,
    fontSize: 12,
    lineHeight: 18,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    marginBottom: SIZES.spacingMd,
    ...SHADOWS.light,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: COLORS.white,
    paddingVertical: 16,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SIZES.spacingLg,
  },
  secondaryButtonText: {
    color: COLORS.primaryDark,
    fontWeight: 'bold',
    fontSize: 16,
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: SIZES.spacingSm,
  },
  linkText: {
    color: COLORS.gray,
    fontSize: 15,
    fontWeight: '500',
  }
});
