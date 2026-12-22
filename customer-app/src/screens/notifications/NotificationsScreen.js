// src/screens/notifications/NotificationsScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useNotifications } from '../../hooks/useNotifications';
import COLORS from '../../constants/colors';
import { SIZES } from '../../constants/theme';
import GlassCard from '../../components/GlassCard';
import EmptyState from '../../components/EmptyState';
import SkeletonLoader from '../../components/SkeletonLoader';

const FILTERS = ['All', 'Orders', 'Promotions', 'Messages'];

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications(navigation);
  
  const [activeFilter, setActiveFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(false); // Can hook up to actual loading state if needed

  const handleNotificationTap = (item) => {
    markAsRead(item.id);
    if (item.type === 'order' && item.orderId) {
      navigation.navigate('OrderTrackingScreen', { orderId: item.orderId });
    } else if (item.type === 'chat') {
      navigation.navigate('MessageScreen');
    } else if (item.type === 'promo') {
      navigation.navigate('MainTabs', { screen: 'HomeTab' });
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Orders') return n.type === 'order';
    if (activeFilter === 'Promotions') return n.type === 'promo';
    if (activeFilter === 'Messages') return n.type === 'chat';
    return true;
  });

  const getEmojiForType = (type) => {
    switch(type) {
      case 'order': return '📦';
      case 'promo': return '🎁';
      case 'chat': return '💬';
      default: return '⚠️';
    }
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHrs / 24);

    if (diffMins < 60) return `${diffMins} mins ago`;
    if (diffHrs < 24) return `${diffHrs} hours ago`;
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity activeOpacity={0.8} onPress={() => handleNotificationTap(item)}>
      <GlassCard style={styles.card}>
        <View style={styles.iconContainer}>
          <Text style={styles.iconText}>{getEmojiForType(item.type)}</Text>
        </View>
        <View style={styles.contentContainer}>
          <Text style={[styles.title, !item.isRead && styles.titleUnread]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {item.body}
          </Text>
          <Text style={styles.time}>{formatTimeAgo(item.createdAt)}</Text>
        </View>
        <View style={styles.rightContainer}>
          {!item.isRead && <View style={styles.unreadDot} />}
          <Text style={styles.chevron}>›</Text>
        </View>
      </GlassCard>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.black} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        {unreadCount > 0 ? (
          <TouchableOpacity onPress={markAllAsRead}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 80 }} />
        )}
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {FILTERS.map(filter => (
            <TouchableOpacity 
              key={filter} 
              style={[styles.filterPill, activeFilter === filter && styles.filterPillActive]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={{ padding: SIZES.spacingMd }}>
          <SkeletonLoader width="100%" height={80} borderRadius={12} style={{ marginBottom: 12 }} />
          <SkeletonLoader width="100%" height={80} borderRadius={12} style={{ marginBottom: 12 }} />
          <SkeletonLoader width="100%" height={80} borderRadius={12} />
        </View>
      ) : (
        <FlatList
          data={filteredNotifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState 
              emoji="🔔"
              title="No notifications yet"
              subtitle="We'll notify you about orders and special offers."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.spacingMd, paddingVertical: SIZES.spacingSm,
  },
  backBtn: { padding: 8, marginRight: SIZES.spacingSm },
  headerTitle: { fontSize: 28, fontWeight: '900', color: COLORS.black, letterSpacing: -0.5, flex: 1 },
  markAllText: { color: COLORS.primaryDark, fontSize: 13, fontWeight: 'bold' },
  filterContainer: { paddingVertical: SIZES.spacingSm },
  filterScroll: { paddingHorizontal: SIZES.spacingMd },
  filterPill: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: COLORS.lightGray, marginRight: SIZES.spacingSm,
  },
  filterPillActive: { backgroundColor: COLORS.primary },
  filterText: { color: COLORS.gray, fontWeight: '500', fontSize: 14 },
  filterTextActive: { color: COLORS.white, fontWeight: 'bold' },
  listContent: { padding: SIZES.spacingMd, paddingBottom: SIZES.spacingXl },
  card: { flexDirection: 'row', padding: SIZES.spacingMd, marginBottom: SIZES.spacingMd, alignItems: 'center' },
  iconContainer: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(135, 206, 235, 0.2)',
    justifyContent: 'center', alignItems: 'center', marginRight: SIZES.spacingMd,
  },
  iconText: { fontSize: 24 },
  contentContainer: { flex: 1, marginRight: SIZES.spacingSm },
  title: { fontSize: 14, color: COLORS.gray, fontWeight: '500', marginBottom: 2 },
  titleUnread: { color: COLORS.black, fontWeight: 'bold' },
  body: { fontSize: 13, color: COLORS.gray, marginBottom: 4, lineHeight: 18 },
  time: { fontSize: 11, color: COLORS.lightGray, fontWeight: '500' },
  rightContainer: { alignItems: 'flex-end', justifyContent: 'center' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, marginBottom: 8 },
  chevron: { fontSize: 20, color: COLORS.gray },
});
