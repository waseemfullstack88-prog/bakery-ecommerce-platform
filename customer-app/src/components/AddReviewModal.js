import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

const AddReviewModal = ({ visible, onClose, onSubmit }) => {
  const [userName, setUserName] = useState('');
  const [productName, setProductName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!userName.trim() || !comment.trim()) return;
    setLoading(true);
    await onSubmit({ userName, productName, rating, comment });
    setLoading(false);
    setUserName('');
    setProductName('');
    setRating(5);
    setComment('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Add a Review</Text>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <Ionicons name="close" size={24} color={COLORS.black} />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Your Name</Text>
          <TextInput style={styles.input} value={userName} onChangeText={setUserName} placeholder="Enter your name" />

          <Text style={styles.label}>Product Name (Optional)</Text>
          <TextInput style={styles.input} value={productName} onChangeText={setProductName} placeholder="e.g. Chocolate Cake" />

          <Text style={styles.label}>Rating</Text>
          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setRating(star)}>
                <Ionicons name={star <= rating ? 'star' : 'star-outline'} size={32} color="#FBBF24" />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Review Detail</Text>
          <TextInput style={[styles.input, styles.textArea]} value={comment} onChangeText={setComment} placeholder="Write your experience..." multiline numberOfLines={4} />

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.submitText}>Submit Review</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 'bold', color: COLORS.primaryDark },
  label: { fontSize: 14, fontWeight: 'bold', marginBottom: 8, color: COLORS.gray },
  input: { borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#f8fafc', borderRadius: 12, padding: 14, marginBottom: 16, fontSize: 16 },
  textArea: { height: 100, textAlignVertical: 'top' },
  starsContainer: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  submitBtn: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  submitText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
});

export default AddReviewModal;
