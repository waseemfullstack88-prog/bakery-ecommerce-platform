// src/components/QuickActionCard.js
// Compact horizontal action tile with gradient background

import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { SHADOWS } from '../constants/theme';

const QuickActionCard = ({ action, onPress }) => {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.primaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, SHADOWS.light]}
      >
        <Text style={styles.emoji}>{action.emoji}</Text>
        <Text style={styles.label}>{action.label}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 100,
    height: 90,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    padding: 8,
  },
  emoji: {
    fontSize: 28,
    marginBottom: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.white,
    textAlign: 'center',
  },
});

export default QuickActionCard;
