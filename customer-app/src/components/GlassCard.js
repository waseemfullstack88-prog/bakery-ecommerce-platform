// src/components/GlassCard.js
import React from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants/colors';
import { SHADOWS } from '../constants/theme';

const GlassCard = ({ children, style, onPress }) => {
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container 
      style={[styles.card, SHADOWS.light, style]} 
      onPress={onPress}
      activeOpacity={onPress ? 0.8 : 1}
    >
      {children}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    borderRadius: 16,
    padding: 16,
    // Blur effect on iOS handled via backdrop-filter (web only) or specialized libs
    // In React Native, we rely on the semi-transparent background and soft shadows
    overflow: 'hidden',
  },
});

export default GlassCard;
