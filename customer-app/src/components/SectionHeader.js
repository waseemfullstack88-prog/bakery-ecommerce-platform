// src/components/SectionHeader.js
// Row with section title on left and optional action link on right

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants/colors';

const SectionHeader = ({ title, actionLabel, onAction, uppercase, primaryAction }) => {
  return (
    <View style={styles.container}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={styles.verticalBar} />
        <Text style={[styles.title, uppercase && { textTransform: 'uppercase' }]}>{title}</Text>
      </View>
      {actionLabel && onAction && (
        <TouchableOpacity 
          onPress={onAction} 
          style={[styles.actionBtn, primaryAction && { backgroundColor: COLORS.primary }]}
        >
          <Text style={[styles.action, primaryAction && { color: COLORS.white }]}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  verticalBar: {
    width: 4, 
    height: 22, 
    backgroundColor: '#111827', 
    marginRight: 10, 
    borderRadius: 2
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: 0.5,
    textTransform: 'capitalize',
  },
  actionBtn: {
    backgroundColor: '#f3f4f6', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 12
  },
  action: {
    fontSize: 12,
    color: '#111827',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
});

export default SectionHeader;
