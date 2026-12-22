// src/screens/account/SavedAddressesScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl, Modal, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../../../constants/colors';
import { SIZES, SHADOWS } from '../../../constants/theme';
import GlassCard from '../../../components/GlassCard';
import Toast from 'react-native-toast-message';

export default function SavedAddressesScreen() {
  const navigation = useNavigation();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  const loadAddresses = async () => {
    try {
      const stored = await AsyncStorage.getItem('@saved_addresses');
      if (stored) {
        setAddresses(JSON.parse(stored));
      } else {
        setAddresses([]);
      }
    } catch (e) {
      console.error('Failed to load addresses', e);
      Toast.show({ type: 'error', text1: 'Error loading addresses' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadAddresses();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadAddresses();
  };

  const handleDelete = (id) => {
    Alert.alert(
      "Delete Address",
      "Are you sure you want to remove this saved address?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            const updated = addresses.filter(addr => addr.id !== id);
            setAddresses(updated);
            try {
              await AsyncStorage.setItem('@saved_addresses', JSON.stringify(updated));
              Toast.show({ type: 'success', text1: 'Address removed' });
            } catch (e) {
              console.error('Failed to save addresses', e);
              Toast.show({ type: 'error', text1: 'Failed to delete address' });
            }
          }
        }
      ]
    );
  };

  const handleEditPress = (addr) => {
    setEditingAddress({ ...addr });
    setIsEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editingAddress.fullName || !editingAddress.phone || !editingAddress.address || !editingAddress.city) {
      Toast.show({ type: 'error', text1: 'All fields are required' });
      return;
    }

    const cleanPhone = editingAddress.phone.trim();
    if (cleanPhone.length !== 11 || !/^\d+$/.test(cleanPhone)) {
      Toast.show({ type: 'error', text1: 'Invalid Phone Number', text2: 'Please enter a correct phone number' });
      return;
    }

    try {
      const updated = addresses.map(addr => addr.id === editingAddress.id ? editingAddress : addr);
      setAddresses(updated);
      await AsyncStorage.setItem('@saved_addresses', JSON.stringify(updated));
      setIsEditModalVisible(false);
      setEditingAddress(null);
      Toast.show({ type: 'success', text1: 'Address updated' });
    } catch (e) {
      console.error('Failed to update address', e);
      Toast.show({ type: 'error', text1: 'Failed to update address' });
    }
  };

  const renderAddressCard = ({ item }) => (
    <GlassCard style={styles.addressCard}>
      <View style={styles.addressHeader}>
        <View style={styles.addressIconBg}>
          <Ionicons name="location" size={20} color={COLORS.primaryDark} />
        </View>
        <Text style={styles.addressName} numberOfLines={1}>{item.fullName}</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity onPress={() => handleEditPress(item)} style={styles.iconBtn}>
            <Ionicons name="pencil-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.iconBtn}>
            <Ionicons name="trash-outline" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.addressDivider} />

      <View style={styles.addressRow}>
        <Ionicons name="call-outline" size={16} color={COLORS.gray} style={styles.infoIcon} />
        <Text style={styles.addressText}>{item.phone}</Text>
      </View>
      <View style={styles.addressRow}>
        <Ionicons name="map-outline" size={16} color={COLORS.gray} style={styles.infoIcon} />
        <Text style={styles.addressText}>{item.address}</Text>
      </View>
      <View style={styles.addressRow}>
        <Ionicons name="business-outline" size={16} color={COLORS.gray} style={styles.infoIcon} />
        <Text style={styles.addressText}>{item.city}</Text>
      </View>
    </GlassCard>
  );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="location-outline" size={80} color={COLORS.lightGray} />
      <Text style={styles.emptyTitle}>No Saved Addresses</Text>
      <Text style={styles.emptySubtitle}>Addresses you use during checkout will be saved here automatically.</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Saved Address</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={addresses}
        keyExtractor={(item) => item.id}
        renderItem={renderAddressCard}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={!loading ? renderEmptyComponent : null}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      />

      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Address</Text>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={editingAddress?.fullName}
                onChangeText={(text) => setEditingAddress({...editingAddress, fullName: text})}
                placeholder="John Doe"
              />

              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={editingAddress?.phone}
                onChangeText={(text) => setEditingAddress({...editingAddress, phone: text})}
                placeholder="03001234567"
                keyboardType="phone-pad"
              />

              <Text style={styles.inputLabel}>Street Address</Text>
              <TextInput
                style={styles.input}
                value={editingAddress?.address}
                onChangeText={(text) => setEditingAddress({...editingAddress, address: text})}
                placeholder="House 1, Street 2"
                multiline
              />

              <Text style={styles.inputLabel}>City</Text>
              <TextInput
                style={styles.input}
                value={editingAddress?.city}
                onChangeText={(text) => setEditingAddress({...editingAddress, city: text})}
                placeholder="Lahore"
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setIsEditModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveEdit}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.spacingMd, paddingVertical: SIZES.spacingSm,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primaryDark },
  
  listContainer: { padding: SIZES.spacingLg, paddingBottom: SIZES.spacingXl, flexGrow: 1 },
  
  addressCard: { marginBottom: SIZES.spacingLg, padding: SIZES.spacingMd },
  addressHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: SIZES.spacingSm },
  addressIconBg: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(178, 76, 110, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: SIZES.spacingMd },
  addressName: { flex: 1, fontSize: 16, fontWeight: 'bold', color: COLORS.black },
  actionButtons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 8, marginLeft: 4 },
  
  addressDivider: { height: 1, backgroundColor: COLORS.lightGray, marginVertical: SIZES.spacingSm, opacity: 0.5 },
  
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: SIZES.spacingSm },
  infoIcon: { marginRight: SIZES.spacingSm, marginTop: 2 },
  addressText: { flex: 1, fontSize: 14, color: COLORS.black, lineHeight: 20 },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60, paddingHorizontal: SIZES.spacingXl },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.black, marginTop: SIZES.spacingLg, marginBottom: SIZES.spacingSm },
  emptySubtitle: { fontSize: 14, color: COLORS.gray, textAlign: 'center', lineHeight: 22 },

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { 
    backgroundColor: COLORS.white, 
    borderTopLeftRadius: SIZES.radiusXl, 
    borderTopRightRadius: SIZES.radiusXl,
    padding: SIZES.spacingLg,
    maxHeight: '80%'
  },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primaryDark, marginBottom: SIZES.spacingLg, textAlign: 'center' },
  inputLabel: { fontSize: 14, fontWeight: '600', color: COLORS.gray, marginBottom: 6 },
  input: { 
    borderWidth: 1, 
    borderColor: COLORS.lightGray, 
    borderRadius: SIZES.radiusMd, 
    padding: 12, 
    fontSize: 16,
    color: COLORS.black,
    marginBottom: SIZES.spacingMd,
    backgroundColor: COLORS.background
  },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: SIZES.spacingLg, marginBottom: SIZES.spacingXl },
  modalCancelBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: SIZES.radiusLg, backgroundColor: COLORS.lightGray, marginRight: 8 },
  modalCancelText: { fontSize: 16, fontWeight: 'bold', color: COLORS.gray },
  modalSaveBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: SIZES.radiusLg, backgroundColor: COLORS.primary, marginLeft: 8 },
  modalSaveText: { fontSize: 16, fontWeight: 'bold', color: COLORS.white },
});
