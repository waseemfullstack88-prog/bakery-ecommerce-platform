// src/context/CartContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';

const CartContext = createContext();
const CART_STORAGE_KEY = '@bakery_cart';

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
  const parsed = parseFloat(size);
  return isNaN(parsed) ? 1 : parsed;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadCart = async () => {
      try {
        const stored = await AsyncStorage.getItem(CART_STORAGE_KEY);
        if (stored) {
          setCartItems(JSON.parse(stored));
        }
      } catch (error) {
        console.error('Error loading cart:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadCart();
  }, []);

  const saveCart = async (items) => {
    try {
      await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  };

  const addToCart = (product, customization = {}, quantity = 1) => {
    setCartItems(prev => {
      const isItemCake = isCake(product.category);
      const selectedSize = isItemCake ? (customization.size || '1lb') : '1pc';
      const sizeMultiplier = isItemCake ? getMultiplier(selectedSize) : 1;

      // Ensure customization object matches expected structure
      const fullCustomization = {
        size: selectedSize,
        flavor: customization.flavor || 'Standard',
        message: isItemCake ? (customization.message || '') : '',
        themeColor: customization.themeColor || '',
        specialInstructions: isItemCake ? (customization.specialInstructions || '') : '',
        designImageUrl: isItemCake ? (customization.designImageUrl || customization.designImage || null) : null
      };

      // Check if exact same product + configuration exists
      const existingIndex = prev.findIndex(
        item => item.productId === product.id && 
                item.customization.size === fullCustomization.size
      );

      let updated;
      if (existingIndex >= 0) {
        updated = [...prev];
        updated[existingIndex].quantity += quantity;
        updated[existingIndex].customization = fullCustomization;
        updated[existingIndex].weight = selectedSize;
        updated[existingIndex].sizeMultiplier = sizeMultiplier;
        Toast.show({ type: 'success', text1: 'Cart Updated', text2: isItemCake ? 'Cake added! Qty increased 🎂' : 'Quantity increased 🛒' });
      } else {
        const newItem = {
          cartItemId: `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          productId: product.id,
          productName: product.name || product.productName,
          productPrice: product.price,
          originalPrice: product.originalPrice || product.price,
          discount: product.discount || 0,
          image: product.image || (product.images ? product.images[0] : null),
          quantity: quantity,
          customization: fullCustomization,
          isCake: isItemCake,
          weight: isItemCake ? selectedSize : null,
          sizeMultiplier: sizeMultiplier,
          unitPrice: product.price
        };
        updated = [...prev, newItem];
        Toast.show({ type: 'success', text1: 'Added to Cart', text2: 'Added to cart! 🛒' });
      }
      
      saveCart(updated);
      return updated;
    });
  };

  const removeFromCart = (cartItemId) => {
    setCartItems(prev => {
      const updated = prev.filter(item => item.cartItemId !== cartItemId);
      saveCart(updated);
      Toast.show({ 
        type: 'error', 
        text1: 'Removed from Cart', 
        text2: 'The item has been cleared from your cart.',
        position: 'top',
        topOffset: 60
      });
      return updated;
    });
  };

  const updateQuantity = (cartItemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCartItems(prev => {
      const updated = prev.map(item =>
        item.cartItemId === cartItemId ? { ...item, quantity: newQuantity } : item
      );
      saveCart(updated);
      return updated;
    });
  };

  const updateCartItem = (cartItemId, customization, quantity) => {
    setCartItems(prev => {
      const updated = prev.map(item => {
        if (item.cartItemId === cartItemId) {
          const isItemCake = item.isCake;
          const selectedSize = isItemCake ? (customization.size || '1lb') : '1pc';
          const sizeMultiplier = isItemCake ? getMultiplier(selectedSize) : 1;
          
          return {
            ...item,
            quantity: isItemCake ? 1 : quantity,
            customization: {
              ...item.customization,
              size: selectedSize,
              message: isItemCake ? (customization.message || '') : '',
              specialInstructions: isItemCake ? (customization.specialInstructions || '') : '',
              designImageUrl: isItemCake ? (customization.designImageUrl || null) : null
            },
            weight: isItemCake ? selectedSize : null,
            sizeMultiplier: sizeMultiplier
          };
        }
        return item;
      });
      saveCart(updated);
      Toast.show({ type: 'success', text1: 'Cart Updated', text2: 'Cart item details updated! 🛒' });
      return updated;
    });
  };

  const clearCart = () => {
    setCartItems([]);
    AsyncStorage.removeItem(CART_STORAGE_KEY);
  };

  const getCartTotal = () => {
    const subtotal = cartItems.reduce((total, item) => {
      const multiplier = item.sizeMultiplier !== undefined ? item.sizeMultiplier : 1;
      const upcharge = item.sizeMultiplier !== undefined ? 0 : (item.customization.sizeUpcharge || 0);
      const basePrice = (item.productPrice * multiplier) + upcharge;
      const discountAmount = item.discount > 0 ? (basePrice * item.discount / 100) : 0;
      const finalPrice = basePrice - discountAmount;
      return total + (finalPrice * item.quantity);
    }, 0);

    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const deliveryFee = (subtotal >= 3000 || itemCount === 0) ? 0 : 150;
    const total = subtotal + deliveryFee;

    return {
      subtotal,
      deliveryFee,
      discount: 0,
      total,
      itemCount
    };
  };

  const value = {
    cartItems,
    isLoading,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateCartItem,
    clearCart,
    getCartTotal,
    cartCount: cartItems.reduce((sum, item) => sum + item.quantity, 0)
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;
