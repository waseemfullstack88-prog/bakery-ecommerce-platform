// src/screens/auth/SplashScreen.js
// Animated splash screen that auto-redirects based on auth state

import React, { useEffect } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../../constants/colors';
import { useAuth } from '../../context/AuthContext';

const SplashScreen = ({ navigation }) => {
  const { currentUser, loading } = useAuth();

  useEffect(() => {
    // Wait 2.5 seconds then navigate based on auth state
    const timeout = setTimeout(() => {
      if (!loading) {
        // If logged in, RootNavigator in App.js will automatically
        // show AppNavigator. We just need to exit the auth flow.
        // But since SplashScreen is only shown when user is NOT logged in
        // (because RootNavigator checks), we go to Login.
        navigation.replace('Login');
      }
    }, 2500);

    return () => clearTimeout(timeout);
  }, [loading, navigation]);

  return (
    <LinearGradient
      colors={[COLORS.white, COLORS.accentLight]}
      style={styles.container}
    >
      <View style={styles.centerContent}>
        <Image 
          source={require('../../../assets/logo.png')} 
          style={styles.logoImage} 
          resizeMode="contain"
        />

        <Text style={styles.appName}>Alizay Baking</Text>
        <Text style={styles.tagline}>Freshly baked happiness 🎂</Text>
      </View>

      <View style={styles.footer}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContent: {
    alignItems: 'center',
  },
  logoImage: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 5,
  },
  tagline: {
    fontSize: 14,
    color: COLORS.gray,
  },
  footer: {
    position: 'absolute',
    bottom: 50,
  },
});

export default SplashScreen;
