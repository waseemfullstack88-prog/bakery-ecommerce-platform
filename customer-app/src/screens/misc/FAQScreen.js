// src/screens/misc/FAQScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, LayoutAnimation, UIManager, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import COLORS from '../../constants/colors';
import { SIZES, SHADOWS } from '../../constants/theme';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FAQS = [
  {
    icon: 'color-palette-outline',
    q: 'How do I place a custom order?',
    a: 'Go to Home and click on the "Create Your Dream Order" banner under "Design Custom Cakes". You can build custom cakes, cupcakes, donuts, and more. Submit your request, and our admin will provide a custom quote!'
  },
  {
    icon: 'time-outline',
    q: 'How early should I order?',
    a: 'Standard items require a few hours notice. Custom orders require at least 24-48 hours advance booking so our baker has enough time to perfect your design.'
  },
  {
    icon: 'bicycle-outline',
    q: 'What are the delivery options?',
    a: 'We offer standard delivery within the city. The delivery fee is calculated at checkout based on your location and order size.'
  },
  {
    icon: 'card-outline',
    q: 'What payment methods do you accept?',
    a: 'We accept Cash on Delivery as well as secure online bank transfers. Simply upload a screenshot of your payment receipt at checkout for instant processing.'
  },
  {
    icon: 'close-circle-outline',
    q: 'Can I cancel my order?',
    a: 'Orders can only be cancelled while they are in the "Pending" status. Once our baker starts working on it and the status updates, cancellation is no longer possible.'
  },
  {
    icon: 'location-outline',
    q: 'How do I track my order?',
    a: 'Go to Account → Orders. Here you can view the real-time status of your order (e.g., Pending, Confirmed, Delivered).'
  },
  {
    icon: 'refresh-outline',
    q: 'Can I reorder something I loved?',
    a: 'Yes! Simply go to Account → Orders, find your past order, and if the items are still available, you can easily re-add them to your cart.'
  }
];

export default function FAQScreen() {
  const navigation = useNavigation();
  const [expandedIndex, setExpandedIndex] = useState(null);

  const toggleExpand = (index) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help Center</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <LinearGradient 
          colors={['rgba(255, 107, 107, 0.1)', 'rgba(255, 107, 107, 0.0)']}
          style={styles.heroSection}
        >
          <View style={styles.heroIconBg}>
            <Ionicons name="chatbubbles-outline" size={40} color={COLORS.primary} />
          </View>
          <Text style={styles.heroTitle}>How can we help?</Text>
          <Text style={styles.heroSubtitle}>Find answers to our most frequently asked questions below.</Text>
        </LinearGradient>

        <View style={styles.faqList}>
          {FAQS.map((faq, index) => {
            const isExpanded = expandedIndex === index;
            return (
              <View 
                key={index} 
                style={[styles.faqCard, isExpanded && styles.faqCardExpanded]}
              >
                <TouchableOpacity 
                  style={styles.questionRow} 
                  onPress={() => toggleExpand(index)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.iconContainer, isExpanded && { backgroundColor: COLORS.primary }]}>
                     <Ionicons name={faq.icon} size={20} color={isExpanded ? COLORS.white : COLORS.primary} />
                  </View>
                  <Text style={[styles.questionText, isExpanded && styles.questionTextExpanded]}>
                    {faq.q}
                  </Text>
                  <Ionicons 
                    name={isExpanded ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color={isExpanded ? COLORS.primary : COLORS.gray} 
                  />
                </TouchableOpacity>
                
                {isExpanded && (
                  <View style={styles.answerContainer}>
                    <View style={styles.answerLine} />
                    <Text style={styles.answerText}>{faq.a}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.spacingMd, paddingVertical: SIZES.spacingSm,
    backgroundColor: COLORS.white,
    ...SHADOWS.light,
    zIndex: 10
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: COLORS.primaryDark },
  
  scrollContent: { paddingBottom: SIZES.spacingXl },
  
  heroSection: {
    padding: SIZES.spacingXl,
    alignItems: 'center',
    marginBottom: SIZES.spacingMd,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroIconBg: {
    width: 80, height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.white,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: SIZES.spacingMd,
    ...SHADOWS.medium
  },
  heroTitle: { fontSize: 26, fontWeight: '900', color: COLORS.primaryDark, marginBottom: 8 },
  heroSubtitle: { fontSize: 15, color: COLORS.gray, textAlign: 'center', paddingHorizontal: 20, lineHeight: 22 },

  faqList: {
    paddingHorizontal: SIZES.spacingLg,
  },
  faqCard: { 
    marginBottom: SIZES.spacingMd, 
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    ...SHADOWS.light,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  faqCardExpanded: { 
    borderColor: COLORS.primary,
    ...SHADOWS.medium,
  },
  questionRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: SIZES.spacingLg 
  },
  iconContainer: {
    width: 36, height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12
  },
  questionText: { flex: 1, fontSize: 16, fontWeight: '700', color: COLORS.black, paddingRight: SIZES.spacingSm, lineHeight: 22 },
  questionTextExpanded: { color: COLORS.primaryDark },
  answerContainer: { 
    paddingHorizontal: SIZES.spacingLg, 
    paddingBottom: SIZES.spacingLg,
    paddingTop: 0,
    flexDirection: 'row',
  },
  answerLine: {
    width: 3,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    marginRight: 16,
    marginLeft: 16,
    opacity: 0.5
  },
  answerText: { flex: 1, fontSize: 15, color: COLORS.gray, lineHeight: 24, fontWeight: '500' },
});
