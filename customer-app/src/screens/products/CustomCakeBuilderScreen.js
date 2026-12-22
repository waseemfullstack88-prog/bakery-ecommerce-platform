import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Modal, ActivityIndicator, Platform, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import { getFirestore, collection, addDoc, serverTimestamp, doc, updateDoc, increment, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { initializeChat } from '../../firebase/chatService';
import { getAllCategories } from '../../firebase/productService';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/colors';
import GlassCard from '../../components/GlassCard';

const FALLBACK_CONFIG = {
  cake: [
    { name: 'Flavor', type: 'select', options: 'Chocolate, Vanilla, Red Velvet, Marble, Strawberry' },
    { name: 'Sponge Type', type: 'select', options: 'Standard, Premium' },
    { name: 'Number of Layers', type: 'select', options: '1 Layer, 2 Layers, 3 Layers, 4+ Layers' },
    { name: 'Shape', type: 'select', options: 'Round, Square, Heart, Custom' },
    { name: 'Pound/Weight', type: 'select', options: '1 lb, 2 lb, 3 lb, 4 lb, 5 lb, Custom' },
    { name: 'Number of Servings', type: 'select', options: '6-8 People, 10-15 People, 20-30 People, 40+ People' },
    { name: 'Cream/Frosting', type: 'select', options: 'Buttercream, Fondant, Whipped Cream, Ganache' },
    { name: 'Theme', type: 'text', options: '' },
    { name: 'Colors', type: 'text', options: '' },
    { name: 'Toppings', type: 'text', options: '' },
    { name: 'Message on Cake', type: 'text', options: '' }
  ],
  cupcake: [
    { name: 'Quantity', type: 'select', options: '6 pcs, 12 pcs, 18 pcs, 24 pcs, Custom' },
    { name: 'Sponge Flavor', type: 'select', options: 'Vanilla, Chocolate, Red Velvet, Strawberry, Oreo' },
    { name: 'Cream Flavor', type: 'select', options: 'Vanilla, Chocolate, Strawberry, Cream Cheese' },
    { name: 'Cream Color', type: 'text', options: '' },
    { name: 'Filling', type: 'text', options: '' },
    { name: 'Chocolate Drizzle', type: 'select', options: 'Yes, No' },
    { name: 'Chocolate Chunks', type: 'select', options: 'Yes, No' },
    { name: 'Sprinkles', type: 'select', options: 'Yes, No' }
  ],
  cookie: [
    { name: 'Quantity', type: 'select', options: '6 pcs, 12 pcs, 18 pcs, 24 pcs, Custom' },
    { name: 'Cookie Flavor', type: 'select', options: 'Chocolate Chip, Double Chocolate, Sugar, Oatmeal, Peanut Butter' },
    { name: 'Cookie Type', type: 'select', options: 'Soft/Chewy, Crispy, Filled' },
    { name: 'Toppings', type: 'text', options: '' },
    { name: 'Chocolate Chips', type: 'select', options: 'Yes, No' },
    { name: 'Nuts', type: 'text', options: '' },
    { name: 'Filling', type: 'text', options: '' }
  ],
  donut: [
    { name: 'Quantity', type: 'select', options: '6 pcs, 12 pcs, 18 pcs, 24 pcs, Custom' },
    { name: 'Donut Flavor', type: 'select', options: 'Classic Yeast, Cake Donut, None' },
    { name: 'Frosting Flavor', type: 'select', options: 'Vanilla, Chocolate, Strawberry, Caramel, Maple' },
    { name: 'Chocolate Coating', type: 'select', options: 'None, White Chocolate, Dark Chocolate, Milk Chocolate' },
    { name: 'Sprinkles', type: 'select', options: 'Yes, No' },
    { name: 'Nuts', type: 'text', options: '' },
    { name: 'Other Toppings', type: 'text', options: 'Oreo Crumbs, KitKat Pieces, Kinder Topping, Ferrero Topping' }
  ],
  brownie: [
    { name: 'Quantity', type: 'select', options: '6 pcs, 12 pcs, 18 pcs, 24 pcs, Custom' },
    { name: 'Brownie Flavor', type: 'select', options: 'Fudge, Cakey, Blondie' },
    { name: 'Chocolate Type', type: 'select', options: 'Milk, Dark, White' },
    { name: 'Nuts', type: 'text', options: 'Walnut, Almond, None' },
    { name: 'Toppings', type: 'text', options: 'Oreo, Caramel Drizzle, Chocolate Chips, Ganache' }
  ]
};

const CustomCakeBuilderScreen = () => {
  const navigation = useNavigation();
  const { currentUser, userData } = useAuth();
  
  // Steps
  const [step, setStep] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [designImage, setDesignImage] = useState(null);
  const [pendingImage, setPendingImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');

  // Categories
  const [categories, setCategories] = useState([]);
  const [orderCategory, setOrderCategory] = useState(null);
  
  // Dynamic Config
  const [dynamicFields, setDynamicFields] = useState([]);
  const [dynamicValues, setDynamicValues] = useState({});
  const [isLoadingConfig, setIsLoadingConfig] = useState(false);

  // Fixed Fields
  const [orderDate, setOrderDate] = useState(new Date());
  const [deliveryDate, setDeliveryDate] = useState(null);
  const [showOrderDatePicker, setShowOrderDatePicker] = useState(false);
  const [showDeliveryDatePicker, setShowDeliveryDatePicker] = useState(false);
  
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const cats = await getAllCategories();
        if (cats && cats.length > 0) {
          setCategories(cats.filter(c => {
            const isStatusOk = c.status === 'Active' || !c.status;
            const n = c.name?.toLowerCase() || '';
            const isExcluded = n === 'chocolate cake' || n === 'vanilla cake' || n === 'cake';
            return isStatusOk && !isExcluded;
          }));
        } else {
          setCategories([]);
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };
    fetchCats();
  }, []);

  const handleDeleteCategory = (catId) => {
    Alert.alert(
      "Delete Category",
      "Are you sure you want to delete this category?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (catId) {
                await deleteDoc(doc(db, 'categories', catId));
              }
              setCategories(prev => prev.filter(c => c.id !== catId));
              if (orderCategory?.id === catId) setOrderCategory(null);
            } catch (error) {
              Alert.alert("Error", "Could not delete category");
            }
          }
        }
      ]
    );
  };

  const handleCategorySelect = async (cat) => {
    setOrderCategory(cat);
    setIsLoadingConfig(true);
    setDynamicValues({});
    try {
      const lowerName = (cat.name || '').toLowerCase();
      const docRef = doc(db, 'builderConfig', lowerName);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().fields?.length > 0) {
        setDynamicFields(docSnap.data().fields);
      } else {
        // Fallback
        let fallback = FALLBACK_CONFIG.cake;
        if (lowerName.includes('cupcake')) fallback = FALLBACK_CONFIG.cupcake;
        else if (lowerName.includes('cookie')) fallback = FALLBACK_CONFIG.cookie;
        else if (lowerName.includes('donut')) fallback = FALLBACK_CONFIG.donut;
        else if (lowerName.includes('brownie')) fallback = FALLBACK_CONFIG.brownie;
        setDynamicFields(fallback);
      }
    } catch (e) {
      console.error(e);
      setDynamicFields(FALLBACK_CONFIG.cake);
    }
    setIsLoadingConfig(false);
  };

  const handleDateChange = (event, selectedDate, type) => {
    if (Platform.OS === 'android') {
      if (type === 'order') setShowOrderDatePicker(false);
      if (type === 'delivery') setShowDeliveryDatePicker(false);
    }
    if (selectedDate) {
      if (type === 'order') setOrderDate(selectedDate);
      if (type === 'delivery') setDeliveryDate(selectedDate);
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow gallery access to pick an image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        console.log('[pickImage] Selected image:', { uri: asset.uri?.substring(0, 50), hasBase64: !!asset.base64, base64Length: asset.base64?.length });
        setPendingImage({ uri: asset.uri, base64: asset.base64, type: asset.type || asset.mimeType || 'image/jpeg' });
        setDesignImage(null);
      }
    } catch (error) {
      console.error('[pickImage] Error:', error?.message || error);
      Alert.alert('Error', 'Could not open image picker');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow camera access to take a photo.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        console.log('[takePhoto] Captured image:', { uri: asset.uri?.substring(0, 50), hasBase64: !!asset.base64, base64Length: asset.base64?.length });
        setPendingImage({ uri: asset.uri, base64: asset.base64, type: asset.type || asset.mimeType || 'image/jpeg' });
        setDesignImage(null);
      }
    } catch (error) {
      console.error('[takePhoto] Error:', error?.message || error);
      Alert.alert('Error', 'Could not open camera');
    }
  };

  const handleImageOption = () => {
    Alert.alert(
      'Upload Reference Image',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Gallery', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const getBase64FromUri = async (uri) => {
    try {
      if (!uri) {
        console.log('[getBase64FromUri] No URI provided');
        return null;
      }
      console.log('[getBase64FromUri] Processing URI:', uri.substring(0, 60));
      
      if (uri.startsWith('data:image')) {
        const base64 = uri.split(';base64,')[1] || null;
        console.log('[getBase64FromUri] Extracted data URL base64:', !!base64);
        return base64;
      }
      
      if (uri.startsWith('file://') || uri.startsWith('content://')) {
        console.log('[getBase64FromUri] Reading from file system...');
        const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        console.log('[getBase64FromUri] Successfully read base64, length:', base64?.length);
        return base64;
      }
      
      console.log('[getBase64FromUri] URI scheme not recognized');
      return null;
    } catch (err) {
      console.error('[getBase64FromUri] Error:', err?.message || err);
      return null;
    }
  };

  const guessMimeType = (uri) => {
    if (!uri) return 'image/jpeg';
    if (uri.endsWith('.png')) return 'image/png';
    if (uri.endsWith('.gif')) return 'image/gif';
    return 'image/jpeg';
  };

  const buildImageDataUrl = async (uploadImage) => {
    if (!uploadImage?.uri) {
      return null;
    }

    const mimeType = uploadImage.type || uploadImage.mimeType || guessMimeType(uploadImage.uri);

    if (uploadImage.base64) {
      return `data:${mimeType};base64,${uploadImage.base64}`;
    }

    if (uploadImage.uri.startsWith('data:image')) {
      return uploadImage.uri;
    }

    try {
      if (uploadImage.uri.startsWith('file://') || uploadImage.uri.startsWith('content://')) {
        const base64 = await FileSystem.readAsStringAsync(uploadImage.uri, { encoding: FileSystem.EncodingType.Base64 });
        return `data:${mimeType};base64,${base64}`;
      }
    } catch (error) {
      console.warn('[CustomCakeUpload] Could not read image as base64:', error?.message || error);
    }

    return null;
  };

  const handleSubmit = async () => {
    if (!deliveryDate) {
      Alert.alert('Required', 'Please select a Delivery Date before submitting.');
      return;
    }

    setUploading(true);
    setProgressText('Uploading reference image...');
    try {
      let finalImageUrl = '';
      const timestamp = Date.now();
      const userId = currentUser?.uid || 'guest';
      const uploadImage = designImage || pendingImage;

      if (uploadImage) {
        console.log('[CustomCakeUpload] Preparing image data for order submission:', uploadImage.uri?.substring(0, 80));
        finalImageUrl = await buildImageDataUrl(uploadImage);
        console.log('[CustomCakeUpload] Image prepared successfully:', !!finalImageUrl);
      }

      setProgressText('Submitting request details...');
      
      const customOrderData = {
        userId,
        userName: userData?.name || 'Customer',
        userPhone: userData?.phone || currentUser?.phoneNumber || '',
        category: orderCategory?.name || 'Unknown',
        dynamicOptions: dynamicValues,
        specialInstructions,
        designImageUrl: finalImageUrl,
        orderDate: orderDate.toISOString(),
        deliveryDate: deliveryDate.toISOString(),
        status: 'pending_review',
        quotePrice: 0,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'customOrders'), customOrderData);
      
      setProgressText('Starting conversation with admin...');
      const chatId = `chat_${userId}`;
      await initializeChat(userId, userData?.name || 'Customer');

      const introText = `🛒 New Custom Order Request!\nCategory: ${orderCategory?.name}\n` + 
        Object.entries(dynamicValues).map(([k,v]) => `- ${k}: ${v}`).join('\n');

      const messagesRef = collection(db, `chats/${chatId}/messages`);
      await addDoc(messagesRef, {
        senderId: userId,
        senderName: userData?.name || 'Customer',
        text: introText,
        imageUrl: finalImageUrl || null,
        customCakeId: docRef.id,
        messageType: 'custom_order',
        timestamp: serverTimestamp(),
        isRead: false
      });

      const chatRef = doc(db, 'chats', chatId);
      await updateDoc(chatRef, {
        lastMessage: '🛒 New Custom Order Request',
        lastMessageTime: serverTimestamp(),
        adminUnread: increment(1)
      });

      await addDoc(collection(db, 'notifications'), {
        userId: 'admin',
        title: 'New Custom Order 🛒',
        body: `${userData?.name || 'Customer'} has requested a custom order.`,
        type: 'custom_order',
        customCakeId: docRef.id,
        isRead: false,
        createdAt: serverTimestamp()
      });

      setUploading(false);
      setShowSuccess(true);
    } catch (error) {
      console.error('[CustomCakeBuilder] Order submission failed:', {
        message: error?.message,
        code: error?.code,
        stack: error?.stack,
        name: error?.name,
        serverResponse: error?.serverResponse,
        customData: error?.customData
      });
      setUploading(false);
      const errorMsg = error?.message || 'Failed to submit order. Please try again.';
      Alert.alert('Order Error', errorMsg);
    }
  };

  const localImages = {
    'pink_wedding_cake': require('../../../assets/categories/pink_wedding_cake.png'),
    'tasty_brownie': require('../../../assets/categories/tasty_brownie.png'),
    'anniversary_cake': require('../../../assets/categories/anniversary_cake.png'),
    'vanilla_cake': require('../../../assets/categories/vanilla_cake.png'),
    'baby_cake': require('../../../assets/categories/baby_cake.png'),
    'chocolate_cake': require('../../../assets/categories/chocolate_cake.png'),
    'red_velvet_cake': require('../../../assets/categories/red_velvet_cake.png'),
    'cookies': require('../../../assets/categories/cookies.png'),
    'custom_cake': require('../../../assets/categories/custom_cake.png'),
  };

  const getLocalImage = (imageStr) => {
    if (!imageStr) return require('../../../assets/categories/custom_cake.png');
    if (typeof imageStr !== 'string') return imageStr;
    for (const key of Object.keys(localImages)) {
      if (imageStr.includes(key)) return localImages[key];
    }
    if (imageStr.startsWith('http')) return { uri: imageStr };
    return { uri: imageStr };
  };

  const getCategoryEmoji = (cat) => {
    if (cat.emoji) return cat.emoji;
    const n = cat.name?.toLowerCase() || '';
    if (n.includes('cupcake') || n.includes('cup cake')) return '🧁';
    if (n.includes('donut')) return '🍩';
    if (n.includes('brownie')) return '🍫';
    if (n.includes('cookie')) return '🍪';
    if (n.includes('wedding') || n.includes('weednig')) return '💍';
    if (n.includes('custom')) return '🎨';
    if (n.includes('anniversary')) return '🎉';
    if (n.includes('vanilla')) return '🍦';
    if (n.includes('chocolate')) return '🍮';
    if (n.includes('red velvet')) return '❤️';
    if (n.includes('baby')) return '🍼';
    return '🍰';
  };

  const renderStep1 = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Text style={[styles.stepTitle, { textAlign: 'center', marginBottom: 6 }]}>What would you like to order?</Text>
      <Text style={{ textAlign: 'center', color: COLORS.gray, fontSize: 14, marginBottom: 24, fontStyle: 'italic', paddingHorizontal: 20, lineHeight: 20 }}>
        Feel free to customize exactly what you need—you can always skip anything you don't! ✨
      </Text>
      <View style={styles.categoryGrid}>
        {categories.map(c => {
          const isSelected = orderCategory?.id === c.id;
          return (
            <TouchableOpacity
              key={c.id}
              activeOpacity={0.8}
              style={[
                styles.categoryCard,
                isSelected && styles.categoryCardActive
              ]}
              onPress={() => handleCategorySelect(c)}
            >
              <LinearGradient
                colors={isSelected ? ['#fdf2f8', '#fce7f3'] : ['#ffffff', '#f8fafc']}
                style={styles.cardGradient}
              >
                {c.image ? (
                  <Image source={getLocalImage(c.image)} style={styles.catImage} />
                ) : (
                  <Text style={styles.catEmoji}>{c.emoji || getCategoryEmoji(c)}</Text>
                )}
                <Text style={[styles.catName, isSelected && styles.catNameActive]}>{c.name}</Text>
                {isSelected && (
                  <View style={styles.activeCheck}>
                    <Ionicons name="checkmark" size={12} color="#fff" />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );

  const renderStep2 = () => {
    if (isLoadingConfig) {
      return <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 50 }} />;
    }
    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.stepTitle}>Customize Your Order</Text>
        
        {/* Dynamic Fields */}
        {dynamicFields.map((field, idx) => {
          if (field.type === 'select') {
            const opts = field.options.split(',').map(s => s.trim()).filter(s => s);
            if (!opts.some(o => o.toLowerCase() === 'custom')) {
              opts.push('Custom');
            }
            
            return (
              <View key={idx} style={styles.fieldBox}>
                <Text style={styles.label}>{field.name}</Text>
                <View style={styles.pillRow}>
                  {opts.map(opt => {
                    if (opt.toLowerCase() === 'custom') {
                      const isPredefined = opts.filter(o => o.toLowerCase() !== 'custom').includes(dynamicValues[field.name]);
                      const customVal = isPredefined ? '' : (dynamicValues[field.name] || '');
                      return (
                        <TextInput
                          key={opt}
                          style={[styles.pill, { minWidth: 100, paddingVertical: 8, paddingHorizontal: 12, color: COLORS.black }]}
                          placeholder="Type custom..."
                          placeholderTextColor={COLORS.gray}
                          value={customVal}
                          onChangeText={(val) => setDynamicValues(p => ({ ...p, [field.name]: val }))}
                        />
                      );
                    }

                    const selected = dynamicValues[field.name] === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[styles.pill, selected && styles.pillActive]}
                        onPress={() => setDynamicValues(p => ({ ...p, [field.name]: opt }))}
                      >
                        <Text style={[styles.pillText, selected && styles.pillTextActive]}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          } else {
            return (
              <View key={idx} style={styles.fieldBox}>
                <Text style={styles.label}>{field.name}</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder={`Enter ${field.name.toLowerCase()}...`}
                  value={dynamicValues[field.name] || ''}
                  onChangeText={(val) => setDynamicValues(p => ({ ...p, [field.name]: val }))}
                />
              </View>
            );
          }
        })}
      </ScrollView>
    );
  };

  const renderStep3 = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Text style={styles.stepTitle}>Additional Details</Text>

      {/* Order Dates */}
      <GlassCard style={styles.datesCard}>
        <Text style={[styles.sectionHeader, { marginTop: 0 }]}>Dates</Text>
        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.labelSmall}>Order Placed Date</Text>
            {Platform.OS === 'ios' ? (
              <DateTimePicker value={orderDate} mode="date" onChange={(e, d) => handleDateChange(e, d, 'order')} />
            ) : (
              <TouchableOpacity style={styles.dateBtn} onPress={() => setShowOrderDatePicker(true)}>
                <Text>{orderDate.toLocaleDateString()}</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.labelSmall}>Delivery Date</Text>
            {Platform.OS === 'ios' ? (
              <DateTimePicker value={deliveryDate || new Date()} mode="date" minimumDate={new Date()} onChange={(e, d) => handleDateChange(e, d, 'delivery')} />
            ) : (
              <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDeliveryDatePicker(true)}>
                <Text style={{ color: deliveryDate ? COLORS.black : COLORS.gray }}>
                  {deliveryDate ? deliveryDate.toLocaleDateString() : 'Select Date'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        
        {showOrderDatePicker && (
          <DateTimePicker value={orderDate} mode="date" onChange={(e, d) => handleDateChange(e, d, 'order')} />
        )}
        {showDeliveryDatePicker && (
          <DateTimePicker value={deliveryDate || new Date()} mode="date" minimumDate={new Date()} onChange={(e, d) => handleDateChange(e, d, 'delivery')} />
        )}
      </GlassCard>

      <Text style={styles.label}>Upload Reference Image</Text>
      {designImage ? (
        <View style={[styles.uploadedBox, { flexDirection: 'column', alignItems: 'stretch' }]}>
          <Image source={{ uri: designImage.uri || designImage }} style={{ width: '100%', height: 200, borderRadius: 12, backgroundColor: '#f1f5f9', marginBottom: 12 }} resizeMode="contain" />
          <Text style={{ textAlign: 'center', color: '#15803d', fontWeight: 'bold', marginBottom: 12 }}>✅ Photo attached and ready to be sent to admin!</Text>
          <TouchableOpacity style={{ backgroundColor: '#ef4444', padding: 12, borderRadius: 12, alignItems: 'center' }} onPress={() => setDesignImage(null)}>
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Remove & Change Photo</Text>
          </TouchableOpacity>
        </View>
      ) : pendingImage ? (
        <View style={[styles.uploadedBox, { flexDirection: 'column', alignItems: 'stretch' }]}>
          <Image source={{ uri: pendingImage.uri || pendingImage }} style={{ width: '100%', height: 200, borderRadius: 12, backgroundColor: '#f1f5f9', marginBottom: 12 }} resizeMode="contain" />
          <TouchableOpacity style={{ backgroundColor: COLORS.primary, padding: 14, borderRadius: 12, alignItems: 'center', marginBottom: 8 }} onPress={() => { setDesignImage(pendingImage); setPendingImage(null); }}>
            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Attach Photo to Admin</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ backgroundColor: '#ef4444', padding: 12, borderRadius: 12, alignItems: 'center' }} onPress={() => setPendingImage(null)}>
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.uploadBox} onPress={handleImageOption}>
          <Ionicons name="camera-outline" size={32} color={COLORS.primary} />
          <Text style={styles.uploadLabel}>Attach a Photo</Text>
          <Text style={styles.uploadSub}>Tap to select. The editor will let you attach, rotate, or flip your image! ✂️</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.label}>Special Instructions</Text>
      <TextInput
        style={[styles.textInput, styles.textArea]}
        placeholder="Any special requests..."
        placeholderTextColor={COLORS.gray}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        value={specialInstructions}
        onChangeText={setSpecialInstructions}
      />
    </ScrollView>
  );

  const renderStep4 = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
      <Text style={[styles.stepTitle, { textAlign: 'center' }]}>Order Summary</Text>

      <GlassCard style={styles.summaryCard}>
        <View style={styles.summaryRow}><Text style={styles.sumLabel}>Category</Text><Text style={styles.sumValue}>{orderCategory?.name}</Text></View>
        <View style={styles.summaryRow}><Text style={styles.sumLabel}>Order Date</Text><Text style={styles.sumValue}>{orderDate.toLocaleDateString()}</Text></View>
        <View style={styles.summaryRow}><Text style={styles.sumLabel}>Delivery Date</Text><Text style={styles.sumValue}>{deliveryDate ? deliveryDate.toLocaleDateString() : 'Not Selected'}</Text></View>
        
        {Object.entries(dynamicValues).map(([k,v]) => (
          v ? <View key={k} style={styles.summaryRow}><Text style={styles.sumLabel}>{k}</Text><Text style={styles.sumValue}>{v}</Text></View> : null
        ))}
        
        {(designImage || pendingImage) && <View style={styles.summaryRow}><Text style={styles.sumLabel}>Reference Image</Text><Text style={styles.sumValue}>Attached ✅</Text></View>}
        {specialInstructions ? <View style={[styles.summaryRow, { borderBottomWidth: 0 }]}><Text style={styles.sumLabel}>Instructions</Text><Text style={styles.sumValue}>Added ✅</Text></View> : null}
      </GlassCard>

      <GlassCard style={styles.priceEstCard}>
        <Text style={styles.estLabel}>Final Pricing</Text>
        <Text style={styles.estPrice}>To Be Determined</Text>
        <Text style={styles.estNote}>The exact price depends on your custom requirements. Submit your request to chat with our admin and get the final price of your order.</Text>
      </GlassCard>

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
        <Text style={styles.submitBtnText}>Submit Order Request</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => step > 1 ? setStep(step - 1) : navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.black} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Custom Order Builder</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(step / 4) * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>Step {step} of 4</Text>
      </View>

      <View style={styles.content}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </View>

      {step < 4 && (
        <View style={styles.navButtons}>
          {step > 1 && (
            <TouchableOpacity style={styles.prevBtn} onPress={() => setStep(step - 1)}>
              <Text style={styles.prevBtnText}>Previous</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.nextBtn,
              ((step === 1 && !orderCategory) || (step === 3 && !deliveryDate)) && { opacity: 0.5 }
            ]}
            disabled={(step === 1 && !orderCategory) || (step === 3 && !deliveryDate)}
            onPress={() => setStep(step + 1)}
          >
            <Text style={styles.nextBtnText}>Next</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal visible={uploading} transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { padding: 40 }]}>
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginBottom: 20 }} />
            <Text style={styles.modalTitle}>Processing</Text>
            <Text style={styles.modalText}>{progressText}</Text>
          </View>
        </View>
      </Modal>

      <Modal visible={showSuccess} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity 
              style={{ position: 'absolute', top: 20, left: 20, zIndex: 10 }}
              onPress={() => {
                setShowSuccess(false);
                navigation.goBack();
              }}
            >
              <Ionicons name="arrow-back" size={28} color={COLORS.black} />
            </TouchableOpacity>
            
            <Text style={styles.modalEmoji}>🎉</Text>
            <Text style={styles.modalTitle}>Request Sent!</Text>
            <Text style={styles.modalText}>Your custom request has been submitted successfully!</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => {
              setShowSuccess(false);
              navigation.navigate('MessageScreen');
            }}>
              <Text style={styles.modalBtnText}>Chat with Admin 💬</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  progressContainer: { paddingHorizontal: 16, marginBottom: 10 },
  progressTrack: { height: 6, backgroundColor: COLORS.lightGray, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  progressText: { fontSize: 12, color: COLORS.gray, textAlign: 'right', marginTop: 4 },
  content: { flex: 1, paddingHorizontal: 16 },
  stepTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.black, marginBottom: 20, marginTop: 10 },
  
  // Grid
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center', paddingBottom: 20 },
  categoryCard: { width: '45%', aspectRatio: 1, borderRadius: 20, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
  categoryCardActive: { transform: [{ scale: 1.05 }], shadowColor: COLORS.primary, shadowOpacity: 0.4, shadowRadius: 12 },
  cardGradient: { flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', padding: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  catImage: { width: 60, height: 60, marginBottom: 12, borderRadius: 12 },
  catEmoji: { fontSize: 40, marginBottom: 12 },
  catName: { fontSize: 15, fontWeight: '700', color: COLORS.gray, textAlign: 'center' },
  catNameActive: { color: COLORS.primary },
  activeCheck: { position: 'absolute', top: 10, right: 10, backgroundColor: COLORS.primary, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  // Forms
  sectionHeader: { fontSize: 18, fontWeight: 'bold', marginBottom: 12, color: COLORS.black, marginTop: 10 },
  label: { fontSize: 14, fontWeight: '700', color: COLORS.black, marginBottom: 8 },
  labelSmall: { fontSize: 12, fontWeight: '600', color: COLORS.gray, marginBottom: 4 },
  fieldBox: { marginBottom: 20 },
  
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: COLORS.lightGray, backgroundColor: COLORS.white },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 13, color: COLORS.gray, fontWeight: '500' },
  pillTextActive: { color: COLORS.white, fontWeight: 'bold' },

  textInput: { backgroundColor: COLORS.lightGray, borderRadius: 12, padding: 14, fontSize: 14, color: COLORS.black },
  textArea: { minHeight: 90 },
  
  datesCard: { padding: 16, marginBottom: 20 },
  dateRow: { flexDirection: 'row', gap: 16 },
  dateBtn: { backgroundColor: COLORS.lightGray, borderRadius: 8, padding: 12 },

  uploadBox: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: COLORS.primary, borderRadius: 12, padding: 20, alignItems: 'center', backgroundColor: 'rgba(135,206,235,0.05)', marginBottom: 20 },
  uploadLabel: { color: COLORS.primary, fontWeight: '600', marginTop: 6 },
  uploadSub: { fontSize: 12, color: COLORS.gray, marginTop: 2 },
  uploadedBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.lightGray, borderRadius: 12, padding: 14, marginBottom: 20 },
  uploadedRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  uploadedText: { color: COLORS.success, fontWeight: '600' },

  summaryCard: { padding: 16, marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  sumLabel: { fontSize: 14, color: COLORS.gray, flex: 1 },
  sumValue: { fontSize: 14, fontWeight: '600', color: COLORS.black, flex: 1, textAlign: 'right' },

  priceEstCard: { padding: 16, marginBottom: 24, alignItems: 'center', backgroundColor: '#f0fdf4', borderColor: '#86efac', borderWidth: 1, borderRadius: 16 },
  estLabel: { fontSize: 14, color: '#166534', fontWeight: '800', marginBottom: 6, letterSpacing: 2, textTransform: 'uppercase' },
  estPrice: { fontSize: 24, fontWeight: 'bold', color: '#15803d', marginBottom: 8, fontStyle: 'italic', letterSpacing: 1 },
  estNote: { fontSize: 13, color: '#166534', textAlign: 'center', lineHeight: 20, fontWeight: '500' },

  navButtons: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: Platform.OS === 'ios' ? 50 : 40, paddingTop: 10, gap: 12, backgroundColor: COLORS.white },
  prevBtn: { flex: 1, height: 54, borderRadius: 16, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  prevBtnText: { color: COLORS.primary, fontWeight: 'bold', fontSize: 16 },
  nextBtn: { flex: 1, height: 54, borderRadius: 16, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  nextBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },

  submitBtn: { backgroundColor: COLORS.primary, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  submitBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 30 },
  modalContent: { backgroundColor: COLORS.white, borderRadius: 24, padding: 30, alignItems: 'center', width: '100%' },
  modalEmoji: { fontSize: 60, marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.black, marginBottom: 10 },
  modalText: { fontSize: 14, color: COLORS.gray, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
  modalBtn: { backgroundColor: COLORS.primary, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', width: '100%' },
  modalBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
});

export default CustomCakeBuilderScreen;
