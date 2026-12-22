// src/screens/misc/TermsScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import COLORS from '../../constants/colors';
import { SIZES } from '../../constants/theme';

export default function TermsScreen() {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Conditions</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.lastUpdated}>Last Updated: July 9, 2026</Text>
        
        <Text style={styles.heading}>1. Order Placement and Confirmation</Text>
        <Text style={styles.paragraph}>
          By placing an order through the Alizay Baking App, you agree to these Terms and Conditions. Orders are only considered confirmed once you receive an official confirmation notification and the status changes to "Confirmed". We reserve the right to cancel any order prior to confirmation.
        </Text>

        <Text style={styles.heading}>2. No Return/Refund Policy</Text>
        <Text style={styles.paragraph}>
          Due to the perishable nature of our products, all orders are final once confirmed. We do not offer returns or refunds. If you have an issue with the quality of your received item, please contact us via the Chat feature within 2 hours of delivery for assistance.
        </Text>

        <Text style={styles.heading}>3. Custom Order Terms</Text>
        <Text style={styles.paragraph}>
          Custom cakes require a minimum of 24 hours advance notice. The final design may vary slightly from reference images provided, as each cake is handcrafted. Changes to custom orders cannot be made within 12 hours of the scheduled delivery time.
        </Text>

        <Text style={styles.heading}>4. Delivery Policy</Text>
        <Text style={styles.paragraph}>
          We deliver within the specified city limits. A standard delivery fee of PKR 150 applies to orders below PKR 3,000. While we strive to deliver within the selected time slot, delays may occur due to traffic or weather conditions.
        </Text>

        <Text style={styles.heading}>5. Payment Terms</Text>
        <Text style={styles.paragraph}>
          We accept Cash on Delivery and various digital payments (Easypaisa, JazzCash, NayaPay, Bank Transfer). For digital payments, orders will only be processed after payment proof (screenshot) is verified by our admin.
        </Text>

        <Text style={styles.heading}>6. User Account Responsibility</Text>
        <Text style={styles.paragraph}>
          You are responsible for maintaining the confidentiality of your account information and for all activities under your account. Ensure your delivery address and contact number are accurate to avoid delivery issues.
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
