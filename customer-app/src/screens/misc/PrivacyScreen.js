// src/screens/misc/PrivacyScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import COLORS from '../../constants/colors';
import { SIZES } from '../../constants/theme';

export default function PrivacyScreen() {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.lastUpdated}>Last Updated: July 9, 2026</Text>
        
        <Text style={styles.heading}>1. Data Collection</Text>
        <Text style={styles.paragraph}>
          We collect personal information necessary to process your orders and provide a seamless experience. This includes your name, email address, phone number, and delivery address. We also collect device push tokens to send you order updates.
        </Text>

        <Text style={styles.heading}>2. How Your Data is Used</Text>
        <Text style={styles.paragraph}>
          Your data is used exclusively to:
          {"\n"}• Process and deliver your bakery orders.
          {"\n"}• Communicate with you regarding your order status.
          {"\n"}• Provide customer support via the in-app chat.
          {"\n"}• Send promotional offers (which you can opt out of).
        </Text>

        <Text style={styles.heading}>3. Data Storage and Security</Text>
        <Text style={styles.paragraph}>
          Your data is securely stored using Firebase (Google Cloud). We implement industry-standard security measures to protect your personal information from unauthorized access, alteration, or disclosure.
        </Text>

        <Text style={styles.heading}>4. No Sharing with Third Parties</Text>
        <Text style={styles.paragraph}>
          Alizay Baking respects your privacy. We do not sell, trade, or otherwise transfer your personally identifiable information to outside parties. This does not include trusted third parties who assist us in operating our app (like Firebase), so long as those parties agree to keep this information confidential.
        </Text>

        <Text style={styles.heading}>5. Your Rights</Text>
        <Text style={styles.paragraph}>
          You have the right to access, update, or request deletion of your personal data at any time. You can edit your profile information directly in the Account tab or contact us via chat for further assistance.
        </Text>

        <Text style={styles.heading}>6. Contact Information</Text>
        <Text style={styles.paragraph}>
          If you have any questions regarding this privacy policy, you may contact us using the in-app chat feature or by emailing privacy@alizaybaking.com.
        </Text>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.spacingMd, paddingVertical: SIZES.spacingSm,
    borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primaryDark },
  scrollContent: { padding: SIZES.spacingLg },
  lastUpdated: { fontSize: 13, color: COLORS.gray, marginBottom: SIZES.spacingLg, fontStyle: 'italic' },
  heading: { fontSize: 16, fontWeight: 'bold', color: COLORS.primaryDark, marginBottom: 8, marginTop: 16 },
  paragraph: { fontSize: 14, color: COLORS.black, lineHeight: 22, marginBottom: SIZES.spacingMd },
});
