// src/screens/cart/CheckoutScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext'; // Assuming AuthContext exists
import { placeOrder } from '../../firebase/orderService';
import { createNotification } from '../../firebase/notificationService';
import { PAYMENT_METHODS } from '../../constants/orderConstants';
import COLORS from '../../constants/colors';
import { SIZES, SHADOWS } from '../../constants/theme';
import GlassCard from '../../components/GlassCard';
import Toast from 'react-native-toast-message';

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { cartItems, getCartTotal, clearCart, updateQuantity } = useCart();
  const { userData, currentUser } = useAuth() || { userData: {}, currentUser: { uid: 'guest' } };
  const { subtotal, deliveryFee: rawDeliveryFee, discount, total: rawTotal } = getCartTotal();
  const [fulfillmentType, setFulfillmentType] = useState('delivery'); // 'delivery' or 'pickup'

  const deliveryFee = fulfillmentType === 'delivery' ? 150 : 0;
  const total = subtotal + deliveryFee - discount;

  const renderBillSummary = () => (
    <GlassCard style={[styles.summaryCard, { marginTop: SIZES.spacingMd, marginBottom: SIZES.spacingMd }]}>
      <Text style={styles.summaryTitle}>Billing Summary</Text>
      <View style={styles.summaryDivider} />
      
      <View style={styles.summaryRow}>
        <Text style={styles.summaryText}>Subtotal</Text>
        <Text style={styles.summaryItemPrice}>PKR {subtotal.toLocaleString()}</Text>
      </View>
      
      <View style={styles.summaryRow}>
        <Text style={styles.summaryText}>Fulfillment</Text>
        <Text style={styles.summaryItemPrice}>
          {fulfillmentType === 'delivery' ? 'Home Delivery 🚚' : 'Bakery Pickup 🏪'}
        </Text>
      </View>

      <View style={styles.summaryRow}>
        <Text style={styles.summaryText}>Delivery Charges</Text>
        <Text style={fulfillmentType === 'delivery' ? styles.summaryItemPrice : { color: COLORS.success, fontWeight: 'bold' }}>
          {fulfillmentType === 'delivery' ? `PKR ${deliveryFee.toLocaleString()}` : 'Free'}
        </Text>
      </View>

      {discount > 0 && (
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>Discount</Text>
          <Text style={{ color: COLORS.success, fontWeight: 'bold' }}>-PKR {discount.toLocaleString()}</Text>
        </View>
      )}

      <View style={styles.summaryTotalRow}>
        <Text style={styles.summaryTotalText}>Total Bill</Text>
        <Text style={styles.summaryTotalText}>PKR {total.toLocaleString()}</Text>
      </View>
    </GlassCard>
  );

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (cartItems.length === 0 && step === 3) {
      navigation.goBack();
    }
  }, [cartItems, navigation, step]);

  // Step 1 State
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  
  const [fullName, setFullName] = useState(userData?.name || '');
  const [phone, setPhone] = useState(userData?.phone || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');
  const [addressErrors, setAddressErrors] = useState({});

  // Step 2 State
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [customTime, setCustomTime] = useState('');
  const [dateOptions, setDateOptions] = useState([]);

  // Step 3 State
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const timeSlots = [
    "10:00 AM – 12:00 PM",
    "12:00 PM – 02:00 PM",
    "02:00 PM – 04:00 PM",
    "04:00 PM – 06:00 PM",
    "06:00 PM – 08:00 PM"
  ];

  useEffect(() => {
    // Generate next 7 days
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const dayName = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' });
      dates.push({
        id: `date_${i}`,
        label: `${dayName}\n${d.getDate()}`,
        fullDate: d.toISOString().split('T')[0]
      });
    }
    setDateOptions(dates);
    
    // Load saved addresses
    const loadAddresses = async () => {
      try {
        const stored = await AsyncStorage.getItem('@saved_addresses');
        if (stored) {
          const parsed = JSON.parse(stored);
          setSavedAddresses(parsed);
          if (parsed.length > 0 && !address) {
            const first = parsed[0];
            setSelectedAddressId(first.id);
            setFullName(first.fullName);
            setPhone(first.phone);
            setAddress(first.address);
            setCity(first.city);
          }
        }
      } catch (e) {
        console.error('Failed to load addresses', e);
      }
    };
    loadAddresses();
  }, []);

  const handleNextStep1 = async () => {
    const errors = {};
    if (!fullName.trim()) errors.fullName = 'Required';
    
    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length !== 11) {
      errors.phone = 'Valid phone required';
      Toast.show({
        type: 'error',
        text1: 'Invalid Phone Number',
        text2: 'Please enter correct phone number.',
      });
      return;
    }

    if (fulfillmentType === 'delivery') {
      if (!address.trim()) errors.address = 'Required';
      if (!city.trim()) errors.city = 'Required';
    }

    if (Object.keys(errors).length > 0) {
      setAddressErrors(errors);
      return;
    }
    setAddressErrors({});

    // Save this address if it's new
    if (fulfillmentType === 'delivery' && !selectedAddressId) {
      const newAddr = {
        id: Date.now().toString(),
        fullName, phone, address, city
      };
      const updated = [newAddr, ...savedAddresses].slice(0, 5); // Keep last 5
      setSavedAddresses(updated);
      setSelectedAddressId(newAddr.id);
      try {
        await AsyncStorage.setItem('@saved_addresses', JSON.stringify(updated));
      } catch (e) { console.error('Failed to save address', e); }
    }

    setStep(2);
  };

  const handleNextStep2 = () => {
    if (!selectedDate) {
      Toast.show({ 
        type: 'error', 
        text1: 'Selection Required', 
        text2: fulfillmentType === 'delivery' ? 'Please select a delivery date.' : 'Please select a pickup date.'
      });
      return;
    }

    setStep(3);
  };

  const handlePlaceOrder = async () => {
    if (!paymentMethod) {
      Toast.show({ type: 'error', text1: 'Payment Required', text2: 'Please select a payment method.' });
      return;
    }

    if (paymentMethod.key === 'card') {
      if (!cardNumber.trim() || !cardName.trim() || !cardExpiry.trim() || !cardCvv.trim()) {
        Toast.show({ type: 'error', text1: 'Card Info Required', text2: 'Please fill out all card fields.' });
        return;
      }
      if (cardNumber.replace(/\s/g, '').length !== 16) {
        Toast.show({ type: 'error', text1: 'Invalid Card Number', text2: 'Card number must be 16 digits.' });
        return;
      }
      if (cardExpiry.length !== 5 || !cardExpiry.includes('/')) {
        Toast.show({ type: 'error', text1: 'Invalid Expiry', text2: 'Expiry date must be in MM/YY format.' });
        return;
      }
      if (cardCvv.length < 3) {
        Toast.show({ type: 'error', text1: 'Invalid CVV', text2: 'CVV must be at least 3 digits.' });
        return;
      }
    }

    setIsSubmitting(true);
    if (paymentMethod.key === 'card') {
      setIsProcessingPayment(true);
      await new Promise(resolve => setTimeout(resolve, 2000));
      setIsProcessingPayment(false);
    }

    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const isSameDay = selectedDate.fullDate === todayStr;

      const orderData = {
        userId: currentUser?.uid || 'guest',
        userName: fullName,
        userPhone: phone,
        userEmail: currentUser?.email || '',
        deliveryAddress: fulfillmentType === 'delivery' ? address : 'Bakery Pickup',
        deliveryCity: fulfillmentType === 'delivery' ? city : 'Bakery Pickup',
        deliveryDate: selectedDate.fullDate,
        deliveryTime: customTime || selectedTime || '',
        specialInstructions: note,
        products: cartItems,
        paymentMethod: paymentMethod.key,
        subtotal,
        deliveryFee,
        discount,
        totalAmount: total,
        fulfillmentType,
        isCustom: cartItems.some(item => item.customization?.designImageUrl),
        status: isSameDay ? 'waiting_for_approval' : 'placed',
        advancePaid: paymentMethod.key === 'card' ? total : 0
      };

      const orderId = await placeOrder(orderData);
      
      // Create notification in Firestore
      if (currentUser && currentUser.uid !== 'guest') {
        const shortId = orderId ? `#${orderId.slice(0, 8).toUpperCase()}` : '';
        await createNotification(
          currentUser.uid,
          'Order Placed! 🎂',
          `Your order ${shortId} has been placed successfully and is pending confirmation.`,
          'order',
          orderId
        );
      }
      
      // Navigate to Confirmation
      navigation.reset({
        index: 0,
        routes: [{ name: 'OrderConfirmationScreen', params: { orderId, orderData } }],
      });
      
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Order Failed', text2: error.message });
      setIsSubmitting(false);
    }
  };

  const renderProgressIndicator = () => (
    <View style={styles.progressContainer}>
      {['Address', 'Date & Time', 'Payment'].map((label, index) => {
        const stepNum = index + 1;
        const isActive = step === stepNum;
        const isDone = step > stepNum;
        
        let pillStyle = [styles.progressPill];
        let textStyle = [styles.progressText];
        
        if (isActive) {
          pillStyle.push(styles.progressPillActive);
          textStyle.push(styles.progressTextActive);
        } else if (isDone) {
          pillStyle.push(styles.progressPillDone);
          textStyle.push(styles.progressTextDone);
        } else {
          pillStyle.push(styles.progressPillUpcoming);
          textStyle.push(styles.progressTextUpcoming);
        }

        return (
          <View key={label} style={pillStyle}>
            <Text style={textStyle}>
              {isDone ? '✓ ' : `${stepNum}. `}{label}
            </Text>
          </View>
        );
      })}
    </View>
  );

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setAddress(addr.address);
    setCity(addr.city);
    setAddressErrors({});
  };

  const handleUseNewAddress = () => {
    setSelectedAddressId(null);
    setFullName(userData?.name || '');
    setPhone(userData?.phone || '');
    setAddress('');
    setCity('');
    setAddressErrors({});
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Fulfillment Method 🚚</Text>

      {/* Fulfillment Toggle Choice */}
      <View style={styles.fulfillmentContainer}>
        <TouchableOpacity 
          style={[styles.fulfillmentOption, fulfillmentType === 'delivery' && styles.fulfillmentOptionActive]}
          onPress={() => setFulfillmentType('delivery')}
        >
          <Text style={styles.fulfillmentOptionEmoji}>🚚</Text>
          <Text style={[styles.fulfillmentOptionText, fulfillmentType === 'delivery' && styles.fulfillmentOptionTextActive]}>Home Delivery</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.fulfillmentOption, fulfillmentType === 'pickup' && styles.fulfillmentOptionActive]}
          onPress={() => setFulfillmentType('pickup')}
        >
          <Text style={styles.fulfillmentOptionEmoji}>🏪</Text>
          <Text style={[styles.fulfillmentOptionText, fulfillmentType === 'pickup' && styles.fulfillmentOptionTextActive]}>Bakery Pickup</Text>
        </TouchableOpacity>
      </View>

      {fulfillmentType === 'delivery' ? (
        <>
          <Text style={styles.sectionSubtitle}>Delivery Address 📍</Text>
          {savedAddresses.length > 0 && (
            <View style={styles.savedAddressesContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.savedScroll}>
                {savedAddresses.map(addr => (
                  <TouchableOpacity 
                    key={addr.id}
                    style={[styles.savedAddressCard, selectedAddressId === addr.id && styles.savedAddressCardActive]}
                    onPress={() => handleSelectSavedAddress(addr)}
                  >
                    <Text style={[styles.savedName, selectedAddressId === addr.id && styles.savedTextActive]} numberOfLines={1}>{addr.fullName}</Text>
                    <Text style={[styles.savedText, selectedAddressId === addr.id && styles.savedTextActive]} numberOfLines={2}>{addr.address}, {addr.city}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity 
                  style={[styles.newAddressCard, !selectedAddressId && styles.newAddressCardActive]}
                  onPress={handleUseNewAddress}
                >
                  <Text style={[styles.newAddressText, !selectedAddressId && styles.savedTextActive]}>+ New Address</Text>
                </TouchableOpacity>
              </ScrollView>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 4, paddingRight: SIZES.spacingMd }}>
                <Text style={{fontSize: 12, color: COLORS.gray, fontStyle: 'italic', marginRight: 4}}>Scroll right for new address</Text>
                <Ionicons name="arrow-forward" size={12} color={COLORS.gray} />
              </View>
            </View>
          )}

          <GlassCard style={styles.formCard}>
            <Text style={styles.inputLabel}>Full Name*</Text>
            <TextInput
              style={[styles.input, addressErrors.fullName && styles.inputError]}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter full name"
            />
            
            <Text style={styles.inputLabel}>Phone Number*</Text>
            <TextInput
              style={[styles.input, addressErrors.phone && styles.inputError]}
              value={phone}
              onChangeText={setPhone}
              placeholder="03XX-XXXXXXX"
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>Delivery Address*</Text>
            <TextInput
              style={[styles.input, styles.textArea, addressErrors.address && styles.inputError]}
              value={address}
              onChangeText={setAddress}
              placeholder="Street, Area, Block..."
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <Text style={styles.inputLabel}>City*</Text>
            <TextInput
              style={[styles.input, addressErrors.city && styles.inputError]}
              value={city}
              onChangeText={setCity}
              placeholder="e.g. Lahore, Karachi"
            />

            <Text style={styles.inputLabel}>Special Delivery Note (optional)</Text>
            <TextInput
              style={styles.input}
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Ring bell twice"
            />
          </GlassCard>
        </>
      ) : (
        <>
          <Text style={styles.sectionSubtitle}>Contact Information 📞</Text>
          <GlassCard style={styles.formCard}>
            <Text style={styles.inputLabel}>Full Name*</Text>
            <TextInput
              style={[styles.input, addressErrors.fullName && styles.inputError]}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter full name"
            />
            
            <Text style={styles.inputLabel}>Phone Number*</Text>
            <TextInput
              style={[styles.input, addressErrors.phone && styles.inputError]}
              value={phone}
              onChangeText={setPhone}
              placeholder="03XX-XXXXXXX"
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>Special Instructions (optional)</Text>
            <TextInput
              style={styles.input}
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Arriving at 5 PM"
            />
          </GlassCard>
        </>
      )}

      {renderBillSummary()}

      <TouchableOpacity style={styles.continueBtn} onPress={handleNextStep1}>
        <Text style={styles.continueBtnText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>
        {fulfillmentType === 'delivery' ? 'When should we deliver?' : 'When will you pick up?'}
      </Text>
      
      <Text style={styles.sectionSubtitle}>Select Date</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.datesScroll}>
        {dateOptions.map(date => {
          const isSelected = selectedDate?.id === date.id;
          return (
            <TouchableOpacity 
              key={date.id} 
              style={[styles.datePill, isSelected && styles.datePillSelected]}
              onPress={() => setSelectedDate(date)}
            >
              <Text style={[styles.dateText, isSelected && styles.dateTextSelected]}>{date.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={[styles.sectionSubtitle, { marginTop: 10, color: COLORS.primaryDark, textTransform: 'uppercase' }]}>ENTER DELIVERY TIME</Text>
      <TextInput
        style={[styles.input, { borderColor: COLORS.primary, borderWidth: 2 }]}
        placeholder="e.g. 05:30 PM"
        value={customTime}
        onChangeText={(text) => {
          setCustomTime(text);
          setSelectedTime(text);
        }}
      />

      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          {fulfillmentType === 'delivery' 
            ? '⏰ Please tell us your preferred delivery time. Custom cakes require at least 24 hours advance notice.' 
            : '⏰ Please tell us your preferred pickup time.'}
        </Text>
      </View>

      {renderBillSummary()}

      <View style={styles.rowButtons}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
          <Ionicons name="arrow-back" size={20} color={COLORS.black} style={{ marginRight: 4 }} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.continueBtnHalf} onPress={handleNextStep2}>
          <Text style={styles.continueBtnText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>How would you like to pay?</Text>

      {PAYMENT_METHODS.map(method => {
        const isSelected = paymentMethod?.key === method.key;
        return (
          <TouchableOpacity 
            key={method.key} 
            activeOpacity={0.8}
            onPress={() => setPaymentMethod(method)}
          >
            <GlassCard style={[styles.paymentCard, isSelected && styles.paymentCardSelected]}>
              <Text style={styles.paymentIcon}>{method.icon}</Text>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentLabel}>{method.label}</Text>
                <Text style={styles.paymentDesc}>{method.description}</Text>
              </View>
              <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]} />
            </GlassCard>
          </TouchableOpacity>
        );
      })}

      {paymentMethod && paymentMethod.key === 'card' && (
        <GlassCard style={[styles.accountDetailsCard, { backgroundColor: '#fdfdfd', borderWidth: 1, borderColor: 'rgba(135, 206, 235, 0.4)' }]}>
          <Text style={[styles.accountTitle, { marginBottom: 15 }]}>Secure Payment Details 💳</Text>
          
          <Text style={[styles.inputLabel, { color: COLORS.primaryDark, fontWeight: '600' }]}>👤 Cardholder Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: '#f0f4f8', borderColor: 'transparent', borderRadius: 12 }]}
            placeholder="e.g. John Doe"
            value={cardName}
            onChangeText={setCardName}
          />
          
          <Text style={[styles.inputLabel, { color: COLORS.primaryDark, fontWeight: '600', marginTop: 10 }]}>🔢 Card Number</Text>
          <TextInput
            style={[styles.input, { backgroundColor: '#f0f4f8', borderColor: 'transparent', borderRadius: 12, fontSize: 16, letterSpacing: 2 }]}
            placeholder="XXXX XXXX XXXX XXXX"
            keyboardType="numeric"
            maxLength={19}
            value={cardNumber}
            onChangeText={(text) => {
              const cleaned = text.replace(/\D/g, '');
              const formatted = cleaned.replace(/(.{4})/g, '$1 ').trim();
              setCardNumber(formatted);
            }}
          />
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <View style={{ width: '48%' }}>
              <Text style={[styles.inputLabel, { color: COLORS.primaryDark, fontWeight: '600' }]}>📅 Expiry Date</Text>
              <TextInput
                style={[styles.input, { backgroundColor: '#f0f4f8', borderColor: 'transparent', borderRadius: 12, textAlign: 'center', fontSize: 16 }]}
                placeholder="MM/YY"
                keyboardType="numeric"
                maxLength={5}
                value={cardExpiry}
                onChangeText={(text) => {
                  let cleaned = text.replace(/\D/g, '');
                  if (cleaned.length > 2) {
                    cleaned = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
                  }
                  setCardExpiry(cleaned);
                }}
              />
            </View>
            <View style={{ width: '48%' }}>
              <Text style={[styles.inputLabel, { color: COLORS.primaryDark, fontWeight: '600' }]}>🔒 CVV</Text>
              <TextInput
                style={[styles.input, { backgroundColor: '#f0f4f8', borderColor: 'transparent', borderRadius: 12, textAlign: 'center', fontSize: 16, letterSpacing: 3 }]}
                placeholder="***"
                keyboardType="numeric"
                maxLength={3}
                secureTextEntry
                value={cardCvv}
                onChangeText={setCardCvv}
              />
            </View>
          </View>
        </GlassCard>
      )}

      {paymentMethod && paymentMethod.key !== 'cod' && paymentMethod.key !== 'card' && (
        <GlassCard style={[styles.accountDetailsCard, { backgroundColor: '#f9f9f9', borderLeftWidth: 4, borderLeftColor: COLORS.primary }]}>
          <Text style={[styles.accountTitle, { marginBottom: 4 }]}>Payment Instructions</Text>
          <Text style={[styles.accountName, { fontSize: 16, color: COLORS.black }]}>Send payment to Alizay Baking</Text>
          <Text style={[styles.accountNumber, { fontSize: 22, color: COLORS.primaryDark, fontWeight: 'bold', marginVertical: 8 }]}>0333-6861680</Text>
          <View style={{ backgroundColor: 'rgba(135, 206, 235, 0.1)', padding: 12, borderRadius: 8, marginTop: 4 }}>
            <Text style={[styles.accountInstruction, { color: COLORS.primaryDark, fontWeight: '600', fontSize: 13, lineHeight: 20 }]}>
              Please take a screenshot of your successful transaction and share it in the chat with our admin. After the payment screenshot is received, your order is confirmed.
            </Text>
          </View>
        </GlassCard>
      )}

      <GlassCard style={styles.summaryCard}>
        <TouchableOpacity 
          style={styles.summaryHeader} 
          onPress={() => setIsSummaryExpanded(!isSummaryExpanded)}
        >
          <Text style={styles.summaryTitle}>Order Summary</Text>
          <Text style={styles.summaryToggle}>{isSummaryExpanded ? 'Hide' : 'View'}</Text>
        </TouchableOpacity>
        
        {isSummaryExpanded && (
          <View style={styles.summaryDetails}>
            {cartItems.map(item => {
              const multiplier = item.sizeMultiplier !== undefined ? item.sizeMultiplier : 1;
              const upcharge = item.sizeMultiplier !== undefined ? 0 : (item.customization?.sizeUpcharge || 0);
              const basePrice = (item.productPrice * multiplier) + upcharge;
              const itemFinalPrice = basePrice * (1 - (item.discount || 0)/100);
              const rowTotal = itemFinalPrice * item.quantity;
              const isCakeItem = item.isCake !== undefined 
                ? item.isCake 
                : (item.productName || '').toLowerCase().includes('cake') && !(item.productName || '').toLowerCase().includes('cupcake');
              
              return (
                <View key={item.cartItemId} style={[styles.summaryItemRow, { alignItems: 'center' }]}>
                  <Text style={[styles.summaryItemName, { flex: 1 }]} numberOfLines={1}>
                    {item.quantity}x {item.productName}
                    {isCakeItem ? ` (${item.customization?.size || '1lb'})` : ''}
                  </Text>
                  <Text style={[styles.summaryItemPrice, { marginRight: 10 }]}>
                    PKR {Math.round(rowTotal).toLocaleString()}
                  </Text>
                  <TouchableOpacity onPress={() => updateQuantity(item.cartItemId, 0)} activeOpacity={0.7}>
                    <Ionicons name="close-circle" size={22} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              );
            })}
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}><Text style={styles.summaryText}>Subtotal</Text><Text style={styles.summaryText}>PKR {subtotal.toLocaleString()}</Text></View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryText}>{fulfillmentType === 'delivery' ? 'Delivery Fee' : 'Fulfillment'}</Text>
              <Text style={styles.summaryText}>
                {fulfillmentType === 'delivery' ? `PKR ${deliveryFee.toLocaleString()}` : 'Pickup (Free)'}
              </Text>
            </View>
            {discount > 0 && <View style={styles.summaryRow}><Text style={styles.summaryText}>Discount</Text><Text style={styles.summaryText}>-PKR {discount.toLocaleString()}</Text></View>}
            <View style={styles.summaryTotalRow}><Text style={styles.summaryTotalText}>Total</Text><Text style={styles.summaryTotalText}>PKR {total.toLocaleString()}</Text></View>
          </View>
        )}
      </GlassCard>

      <View style={styles.rowButtons}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setStep(2)}>
          <Ionicons name="arrow-back" size={20} color={COLORS.black} style={{ marginRight: 4 }} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.placeOrderBtn, isSubmitting && styles.placeOrderBtnDisabled]} 
          onPress={handlePlaceOrder}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.continueBtnText}>Place Order ✓</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {isProcessingPayment && (
        <View style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999
        }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ color: 'white', fontWeight: 'bold', marginTop: 15, fontSize: 16 }}>
            Authorizing payment gateway...
          </Text>
        </View>
      )}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryDark} style={{ marginRight: 6 }} />
          <Text style={styles.headerBackText}>Back to Cart</Text>
        </TouchableOpacity>
      </View>

      {renderProgressIndicator()}

      <ScrollView 
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]} 
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    paddingHorizontal: SIZES.spacingMd,
    paddingVertical: SIZES.spacingSm,
  },
  headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerBackText: {
    color: COLORS.primaryDark,
    fontSize: 16,
    fontWeight: '500',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: SIZES.spacingMd,
    paddingBottom: SIZES.spacingMd,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  progressPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  progressPillActive: {
    backgroundColor: COLORS.primary,
  },
  progressPillDone: {
    backgroundColor: 'rgba(135, 206, 235, 0.2)',
  },
  progressPillUpcoming: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  progressText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  progressTextActive: {
    color: COLORS.white,
  },
  progressTextDone: {
    color: COLORS.primaryDark,
  },
  progressTextUpcoming: {
    color: COLORS.gray,
  },
  scrollContent: {
    padding: SIZES.spacingLg,
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: SIZES.spacingLg,
  },
  formCard: {
    padding: SIZES.spacingLg,
    marginBottom: SIZES.spacingXl,
  },
  inputLabel: {
    fontSize: 13,
    color: COLORS.gray,
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.spacingMd,
    marginBottom: SIZES.spacingMd,
    backgroundColor: COLORS.white,
    fontSize: 15,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  textArea: {
    height: 80,
  },
  continueBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    ...SHADOWS.light,
  },
  continueBtnHalf: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    ...SHADOWS.light,
  },
  continueBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  rowButtons: {
    flexDirection: 'row',
    marginTop: SIZES.spacingLg,
  },
  backBtn: {
    flex: 0.5,
    flexDirection: 'row',
    backgroundColor: COLORS.lightGray,
    paddingVertical: 16,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SIZES.spacingMd,
  },
  backBtnText: {
    color: COLORS.black,
    fontWeight: 'bold',
    fontSize: 16,
  },
  sectionSubtitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: SIZES.spacingMd,
    marginTop: SIZES.spacingSm,
  },
  datesScroll: {
    marginBottom: SIZES.spacingLg,
  },
  datePill: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: SIZES.radiusMd,
    backgroundColor: COLORS.lightGray,
    marginRight: SIZES.spacingSm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  datePillSelected: {
    backgroundColor: COLORS.primary,
  },
  dateText: {
    textAlign: 'center',
    fontSize: 14,
    color: COLORS.black,
    lineHeight: 20,
  },
  dateTextSelected: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SIZES.spacingLg,
  },
  timePill: {
    width: '48%',
    backgroundColor: COLORS.lightGray,
    paddingVertical: 12,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
    marginBottom: SIZES.spacingSm,
  },
  timePillSelected: {
    backgroundColor: COLORS.primary,
  },
  timeText: {
    fontSize: 13,
    color: COLORS.black,
  },
  timeTextSelected: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  infoCard: {
    backgroundColor: 'rgba(135, 206, 235, 0.1)',
    padding: SIZES.spacingMd,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  infoText: {
    color: COLORS.primaryDark,
    fontSize: 13,
    lineHeight: 18,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.spacingMd,
    marginBottom: SIZES.spacingMd,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  paymentCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(135, 206, 235, 0.05)',
  },
  paymentIcon: {
    fontSize: 30,
    marginRight: SIZES.spacingMd,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  paymentDesc: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
  },
  radioCircleSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  accountDetailsCard: {
    padding: SIZES.spacingMd,
    borderColor: COLORS.primary,
    borderWidth: 1,
    backgroundColor: 'rgba(135, 206, 235, 0.05)',
    marginBottom: SIZES.spacingLg,
  },
  accountTitle: {
    fontSize: 13,
    color: COLORS.gray,
  },
  accountName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
    marginTop: 4,
  },
  accountNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
    marginVertical: 4,
  },
  accountInstruction: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 8,
  },
  summaryCard: {
    padding: SIZES.spacingMd,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  summaryToggle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  summaryDetails: {
    marginTop: SIZES.spacingMd,
  },
  summaryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryItemName: {
    flex: 1,
    fontSize: 13,
    color: COLORS.gray,
  },
  summaryItemPrice: {
    fontSize: 13,
    color: COLORS.black,
    fontWeight: '500',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: SIZES.spacingSm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryText: {
    fontSize: 14,
    color: COLORS.gray,
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SIZES.spacingSm,
    paddingTop: SIZES.spacingSm,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  summaryTotalText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
  },
  placeOrderBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    ...SHADOWS.light,
  },
  placeOrderBtnDisabled: {
    backgroundColor: COLORS.gray,
  },
  savedAddressesContainer: {
    marginBottom: SIZES.spacingMd,
  },
  savedScroll: {
    paddingBottom: SIZES.spacingSm,
  },
  savedAddressCard: {
    width: 160,
    padding: SIZES.spacingMd,
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radiusMd,
    marginRight: SIZES.spacingSm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  savedAddressCardActive: {
    backgroundColor: COLORS.primary,
  },
  savedName: {
    fontWeight: 'bold',
    fontSize: 14,
    color: COLORS.black,
    marginBottom: 4,
  },
  savedText: {
    fontSize: 12,
    color: COLORS.gray,
  },
  savedTextActive: {
    color: COLORS.white,
  },
  newAddressCard: {
    width: 120,
    padding: SIZES.spacingMd,
    backgroundColor: 'rgba(135, 206, 235, 0.1)',
    borderRadius: SIZES.radiusMd,
    marginRight: SIZES.spacingSm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newAddressCardActive: {
    backgroundColor: COLORS.primary,
  },
  newAddressText: {
    color: COLORS.primaryDark,
    fontWeight: 'bold',
    fontSize: 13,
  },
  fulfillmentContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.spacingLg,
    gap: SIZES.spacingSm,
  },
  fulfillmentOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: COLORS.lightGray,
    borderRadius: SIZES.radiusMd,
    backgroundColor: COLORS.white,
    gap: 8,
  },
  fulfillmentOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(135, 206, 235, 0.08)',
  },
  fulfillmentOptionEmoji: {
    fontSize: 18,
  },
  fulfillmentOptionText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.gray,
  },
  fulfillmentOptionTextActive: {
    color: COLORS.primaryDark,
  }
});
