// App.js
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Platform, StatusBar, LogBox } from 'react-native';

// Suppress non-critical warnings from Expo Go and third-party libraries
LogBox.ignoreLogs([
  '`expo-notifications` functionality is not fully supported in Expo Go',
  '`new NativeEventEmitter()` was called with a non-null argument without the required',
  'setLayoutAnimationEnabledExperimental is currently a no-op'
]);
import Toast from 'react-native-toast-message';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Context Providers
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { FavoritesProvider } from './src/context/FavoritesContext';
import { StripeProvider } from '@stripe/stripe-react-native';

// Navigators
import AuthNavigator from './src/navigation/AuthNavigator';
import AppNavigator from './src/navigation/AppNavigator';

// Phase 4 Global Components
import NetworkBanner from './src/components/NetworkBanner';
import ErrorBoundary from './src/components/ErrorBoundary';

// Configure push notifications globally
if (Device.isDevice && Constants.executionEnvironment !== 'storeClient') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

if (Platform.OS === 'android' && Constants.executionEnvironment !== 'storeClient') {
  Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF231F7C',
  });
}

const RootNavigator = () => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    // A simple splash or loading screen could be placed here
    return null;
  }

  return (
    <NavigationContainer>
      {currentUser ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""}>
        <ErrorBoundary>
          <AuthProvider>
            <CartProvider>
              <FavoritesProvider>
                <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
                <NetworkBanner />
                <RootNavigator />
                <Toast position="top" topOffset={60} />
              </FavoritesProvider>
            </CartProvider>
          </AuthProvider>
        </ErrorBoundary>
      </StripeProvider>
    </SafeAreaProvider>
  );
}
