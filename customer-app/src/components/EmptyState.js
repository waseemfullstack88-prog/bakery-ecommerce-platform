// src/components/EmptyState.js
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../constants/colors';
import { SIZES } from '../constants/theme';

const EmptyState = ({ icon, image, title, subtitle, buttonLabel, onButtonPress }) => {
  return (
    <View style={styles.container}>
      {image ? (
        <Image source={image} style={styles.imageSticker} resizeMode="contain" />
      ) : (
        <View style={styles.iconWrapper}>
          <Ionicons name={icon || 'document-text-outline'} size={60} color={COLORS.primary} />
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      
      {buttonLabel && onButtonPress && (
        <TouchableOpacity style={styles.button} onPress={onButtonPress}>
          <Text style={styles.buttonText}>{buttonLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.spacingXl,
  },
  iconWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.spacingLg,
  },
  imageSticker: {
    width: 150,
    height: 150,
    marginBottom: SIZES.spacingLg,
    opacity: 0.9,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginBottom: SIZES.spacingLg,
    lineHeight: 20,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.spacingLg,
    paddingVertical: 12,
    borderRadius: SIZES.radiusFull,
  },
  buttonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15,
  }
});

export default EmptyState;
