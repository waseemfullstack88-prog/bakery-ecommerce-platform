// src/components/SkeletonLoader.js
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import COLORS from '../constants/colors';
import { SIZES } from '../constants/theme';
import GlassCard from './GlassCard';

export const SkeletonLoader = ({ width, height, borderRadius = 8, style }) => {
  const fadeAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [fadeAnim]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#E0E0E0',
          opacity: fadeAnim,
        },
        style,
      ]}
    />
  );
};

export const ProductCardSkeleton = () => (
  <GlassCard style={styles.productCard}>
    <SkeletonLoader width="100%" height={120} borderRadius={SIZES.radiusMd} style={{ marginBottom: 8 }} />
    <SkeletonLoader width="80%" height={16} style={{ marginBottom: 6 }} />
    <SkeletonLoader width="60%" height={14} style={{ marginBottom: 12 }} />
    <SkeletonLoader width="40%" height={18} />
  </GlassCard>
);

export const HomeScreenSkeleton = () => (
  <View style={styles.homeContainer}>
    <SkeletonLoader width="100%" height={150} borderRadius={SIZES.radiusLg} style={{ marginBottom: SIZES.spacingLg }} />
    
    <SkeletonLoader width="40%" height={24} style={{ marginBottom: SIZES.spacingMd }} />
    <View style={{ flexDirection: 'row', marginBottom: SIZES.spacingLg }}>
      <SkeletonLoader width={80} height={36} borderRadius={18} style={{ marginRight: 8 }} />
      <SkeletonLoader width={80} height={36} borderRadius={18} style={{ marginRight: 8 }} />
      <SkeletonLoader width={80} height={36} borderRadius={18} />
    </View>

    <SkeletonLoader width="40%" height={24} style={{ marginBottom: SIZES.spacingMd }} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      <View style={{ width: '48%', marginBottom: 16 }}><ProductCardSkeleton /></View>
      <View style={{ width: '48%', marginBottom: 16 }}><ProductCardSkeleton /></View>
    </View>
  </View>
);

export const ChatMessageSkeleton = ({ isRight = false }) => (
  <View style={[styles.chatBubble, isRight ? styles.chatBubbleRight : styles.chatBubbleLeft]}>
    <SkeletonLoader width={180} height={20} style={{ marginBottom: 8 }} />
    <SkeletonLoader width={120} height={20} />
  </View>
);

export const OrderCardSkeleton = () => (
  <GlassCard style={styles.orderCard}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
      <SkeletonLoader width={100} height={16} />
      <SkeletonLoader width={80} height={14} />
    </View>
    <SkeletonLoader width="70%" height={14} style={{ marginBottom: 12 }} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <SkeletonLoader width={80} height={24} borderRadius={12} />
      <SkeletonLoader width={60} height={16} />
    </View>
  </GlassCard>
);

const styles = StyleSheet.create({
  productCard: {
    padding: SIZES.spacingSm,
  },
  homeContainer: {
    padding: SIZES.spacingMd,
  },
  chatBubble: {
    padding: SIZES.spacingMd,
    marginBottom: SIZES.spacingMd,
    maxWidth: '75%',
  },
  chatBubbleLeft: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
  },
  chatBubbleRight: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    borderBottomRightRadius: 4,
  },
  orderCard: {
    padding: SIZES.spacingLg,
    marginBottom: SIZES.spacingMd,
  }
});

export default SkeletonLoader;
