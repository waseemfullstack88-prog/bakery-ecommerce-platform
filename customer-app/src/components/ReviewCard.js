import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { COLORS } from '../constants/colors';

const ReviewCard = ({ review }) => {
  return (
    <View style={styles.cardContainer}>
      <View style={styles.card}>
        
        {/* Header: Avatar, Name */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.initials}>{review.userInitials || 'U'}</Text>
          </View>
          <View style={styles.nameContainer}>
            <Text style={styles.userName} numberOfLines={1}>{review.userName || 'Anonymous'}</Text>
            <Text style={styles.dateText}>{review.date || 'Recent'}</Text>
          </View>
        </View>

        {/* Comment */}
        <Text style={styles.comment} numberOfLines={4}>
          {review.comment}
        </Text>
        
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    width: 310,
    marginRight: 16,
    marginVertical: 12,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  card: {
    padding: 24,
    borderRadius: 20,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#ffedd5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  initials: {
    color: COLORS.primaryDark,
    fontWeight: '800',
    fontSize: 18,
  },
  nameContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  comment: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 24,
    fontStyle: 'normal',
    letterSpacing: 0.2,
  },
});

export default ReviewCard;
