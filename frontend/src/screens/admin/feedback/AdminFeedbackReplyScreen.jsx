import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../../../services/api';

export default function AdminFeedbackReplyScreen({ navigation, route }) {
  const { feedbackId, existingReply } = route.params;
  const [replyText, setReplyText] = useState(existingReply || '');
  const [feedbackSummary, setFeedbackSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchFeedback = async () => {
      try {
        const res = await API.get(`/feedback/${feedbackId}`);
        setFeedbackSummary(res.data.data);
      } catch (error) {
         // ignore, just summary
      } finally {
        setLoading(false);
      }
    };
    fetchFeedback();
  }, [feedbackId]);

  const handleSubmit = async () => {
    if (!replyText.trim()) {
      Alert.alert('Error', 'Please enter a reply');
      return;
    }

    setSubmitting(true);
    try {
      await API.put(`/feedback/${feedbackId}/reply`, { adminReply: replyText });
      Alert.alert('Success', 'Reply sent successfully!');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to send reply');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reply to Feedback</Text>
      </View>

      <View style={styles.content}>
        {/* Feedback Summary Card */}
        {loading ? (
           <ActivityIndicator color="#e50914" />
        ) : feedbackSummary ? (
           <View style={styles.summaryCard}>
              <View style={styles.summaryTop}>
                 <Text style={styles.userName}>{feedbackSummary.user?.name || 'Anonymous'}</Text>
                 <View style={styles.starsRow}>
                    {Array.from({length: 5}).map((_, i) => (
                       <Ionicons key={i} name="star" size={12} color={i < feedbackSummary.rating ? "#e50914" : "#333"} />
                    ))}
                 </View>
              </View>
              <Text style={styles.reviewText}>
                 {feedbackSummary.review.length > 100 ? `${feedbackSummary.review.substring(0, 100)}...` : feedbackSummary.review}
              </Text>
           </View>
        ) : null}

        <Text style={styles.label}>Your Response</Text>
        <TextInput
           style={styles.replyInput}
           multiline
           placeholder="Write a helpful response..."
           placeholderTextColor="#a0a0a0"
           textAlignVertical="top"
           value={replyText}
           onChangeText={setReplyText}
           maxLength={500}
        />
        <Text style={styles.charCount}>{replyText.length} / 500 characters</Text>

        <TouchableOpacity 
           style={styles.submitBtn} 
           onPress={handleSubmit}
           disabled={submitting}
        >
           {submitting ? (
              <ActivityIndicator color="#fff" />
           ) : (
              <Text style={styles.submitBtnText}>SEND REPLY</Text>
           )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingTop: 56, paddingBottom: 16,
    paddingHorizontal: 20, backgroundColor: '#1a1a2e', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)'
  },
  backBtn: { marginRight: 16 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 20, color: '#fff' },
  content: { padding: 20, flex: 1 },
  summaryCard: {
     backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 24,
     borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  userName: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff' },
  starsRow: { flexDirection: 'row', gap: 2 },
  reviewText: { fontFamily: 'CinzelRegular', fontSize: 13, color: '#a0a0a0', fontStyle: 'italic' },
  label: { fontFamily: 'CinzelBold', fontSize: 16, color: '#e50914', marginBottom: 12 },
  replyInput: {
     backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, color: '#fff',
     fontFamily: 'CinzelRegular', fontSize: 15, minHeight: 150, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  charCount: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', textAlign: 'right', marginTop: 8 },
  submitBtn: {
     backgroundColor: '#e50914', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 32
  },
  submitBtnText: { fontFamily: 'CinzelBold', color: '#fff', fontSize: 15, letterSpacing: 2 }
});
