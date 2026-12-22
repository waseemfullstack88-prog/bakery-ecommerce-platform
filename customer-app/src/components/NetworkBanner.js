// src/components/NetworkBanner.js
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import COLORS from '../constants/colors';
import { SHADOWS } from '../constants/theme';

const NetworkBanner = () => {
  const { isConnected } = useNetworkStatus();
  const [wasDisconnected, setWasDisconnected] = useState(false);
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!isConnected) {
      setWasDisconnected(true);
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    } else if (wasDisconnected && isConnected) {
      // Show "Back online" briefly before hiding
      setTimeout(() => {
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setWasDisconnected(false);
        });
      }, 2000);
    }
  }, [isConnected, wasDisconnected]);

  if (isConnected && !wasDisconnected) return null;

  const isOnlineBanner = isConnected && wasDisconnected;
  const bgColor = isOnlineBanner ? COLORS.success : COLORS.error;
  const text = isOnlineBanner ? '✅ Back online!' : '📡 No internet connection';

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: bgColor, transform: [{ translateY: slideAnim }], paddingTop: insets.top || 40 },
      ]}
    >
      <Text style={styles.text}>{text}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    paddingBottom: 10,
    justifyContent: 'flex-end',
    alignItems: 'center',
    ...SHADOWS.light,
  },
  text: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  }
});

export default NetworkBanner;
