// src/navigation/AppNavigator.js
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import BottomTabNavigator from './BottomTabNavigator';
import ProductListScreen from '../screens/products/ProductListScreen';
import ProductDetailScreen from '../screens/products/ProductDetailScreen';
import CustomCakeBuilderScreen from '../screens/products/CustomCakeBuilderScreen';
import AllCategoriesScreen from '../screens/products/AllCategoriesScreen';

// Phase 3 Screens
import CheckoutScreen from '../screens/cart/CheckoutScreen';
import OrderConfirmationScreen from '../screens/orders/OrderConfirmationScreen';
import OrderTrackingScreen from '../screens/orders/OrderTrackingScreen';

// Phase 4 Screens
import MessageScreen from '../screens/chat/MessageScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import OrderHistoryScreen from '../screens/auth/account/OrderHistoryScreen';
import FavoritesScreen from '../screens/auth/account/FavoritesScreen';
import RecentlyViewedScreen from '../screens/auth/account/RecentlyViewedScreen';
import SavedAddressesScreen from '../screens/auth/account/SavedAddressesScreen';
import FAQScreen from '../screens/misc/FAQScreen';
import TermsScreen from '../screens/misc/TermsScreen';
import PrivacyScreen from '../screens/misc/PrivacyScreen';

const Stack = createStackNavigator();

const AppNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Main tabs */}
      <Stack.Screen name="MainTabs" component={BottomTabNavigator} />

      {/* Product Screens */}
      <Stack.Screen name="ProductList" component={ProductListScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="AllCategoriesScreen" component={AllCategoriesScreen} />
      <Stack.Screen name="CustomCakeBuilder" component={CustomCakeBuilderScreen} />
      
      {/* Checkout and Order Screens */}
      <Stack.Screen name="CheckoutScreen" component={CheckoutScreen} />
      <Stack.Screen 
        name="OrderConfirmationScreen" 
        component={OrderConfirmationScreen} 
        options={{ gestureEnabled: false }} // Prevent swipe back on iOS
      />
      <Stack.Screen name="OrderTrackingScreen" component={OrderTrackingScreen} />

      {/* Favorites & History Screens */}
      <Stack.Screen name="FavoritesScreen" component={FavoritesScreen} />
      <Stack.Screen name="RecentlyViewedScreen" component={RecentlyViewedScreen} />
      <Stack.Screen name="SavedAddressesScreen" component={SavedAddressesScreen} />

      {/* Phase 4 Misc & Chat Screens */}
      <Stack.Screen name="MessageScreen" component={MessageScreen} />
      <Stack.Screen name="NotificationsScreen" component={NotificationsScreen} />
      <Stack.Screen name="OrderHistoryScreen" component={OrderHistoryScreen} />
      <Stack.Screen name="FAQScreen" component={FAQScreen} />
      <Stack.Screen name="TermsScreen" component={TermsScreen} />
      <Stack.Screen name="PrivacyScreen" component={PrivacyScreen} />
    </Stack.Navigator>
  );
};

export default AppNavigator;
