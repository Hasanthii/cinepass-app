import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, TextInput, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../../../services/api';

export default function AdminFeedbackDetailScreen({ navigation, route }) {
  const { feedbackId } = route.params;
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchFeedbackDetails = async () => {
    try {
      const res = await API.get(`/feedback/${feedbackId}`);
      setFeedback(res.data.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load feedback details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchFeedbackDetails();
    }, [feedbackId])
  );

  const updateStatus = async (status, reason = '') => {
    try {
      await API.put(`/feedback/${feedbackId}/status`, { status, rejectionReason: reason });
      fetchFeedbackDetails();
      if (status === 'rejected') {
        setRejectModalVisible(false);
        setRejectionReason('');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Feedback', 'Are you sure you want to delete this feedback?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await API.delete(`/feedback/${feedbackId}`);
            navigation.goBack();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete');
          }
      }}
    ]);
  };

  if (loading || !feedback) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#e50914" />
      </View>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return '#4CAF50';
      case 'rejected': return '#e50914';
      default: return '#FFC107';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'approved': return 'Published';
      case 'rejected': return 'Rejected';
      default: return 'Under Review';
    }
  };

  const avatarColor = ['#e50914', '#2196F3', '#4CAF50', '#FF9800', '#9C27B0'][
    (feedback.user?.name?.charCodeAt(0) || 0) % 5
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Feedback Details</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Status Banner */}
        <View style={[styles.statusBanner, { backgroundColor: getStatusColor(feedback.status) }]}>
           <Text style={styles.statusBannerText}>{getStatusText(feedback.status).toUpperCase()}</Text>
        </View>

        {/* User Info Card */}
        <View style={styles.card}>
           <View style={styles.userRow}>
              <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
                 <Text style={styles.avatarText}>{feedback.user?.name ? feedback.user.name.charAt(0).toUpperCase() : '?'}</Text>
              </View>
              <View style={styles.userInfo}>
                 <Text style={styles.userName}>{feedback.user?.name || 'Anonymous'}</Text>
                 <Text style={styles.userEmail}>{feedback.user?.email || 'No email provided'}</Text>
              </View>
              {feedback.isAnonymous && (
                 <View style={styles.anonBadge}>
                    <Text style={styles.anonBadgeText}>Anonymous</Text>
                 </View>
              )}
           </View>
           <Text style={styles.dateText}>Submitted on {new Date(feedback.createdAt).toLocaleString()}</Text>
        </View>

        {/* Rating Card */}
        <View style={styles.card}>
           <View style={styles.ratingRow}>
              <View style={styles.starsLargeRow}>
                 {Array.from({length: 5}).map((_, i) => (
                    <Ionicons key={i} name="star" size={28} color={i < feedback.rating ? "#e50914" : "#333"} />
                 ))}
              </View>
              <Text style={styles.ratingNumber}>{feedback.rating} / 5</Text>
           </View>
           <View style={styles.typeBadge}>
              <Text style={styles.typeText}>{feedback.feedbackType}</Text>
           </View>
        </View>

        {/* Movie Card */}
        {feedback.movie && (
           <View style={styles.card}>
              <View style={styles.movieRow}>
                 <Ionicons name="film" size={20} color="#e50914" />
                 <View style={{ marginLeft: 12 }}>
                    <Text style={styles.movieTitle}>{feedback.movie.title}</Text>
                    <Text style={styles.movieGenre}>{feedback.movie.genre || 'Movie'}</Text>
                 </View>
              </View>
           </View>
        )}

        {/* Review Card */}
        <View style={styles.card}>
           <Text style={styles.reviewHeader}>Feedback Content</Text>
           <Text style={styles.reviewFullText}>{feedback.review}</Text>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
           <View style={styles.statChip}>
              <Ionicons name="thumbs-up" size={16} color="#a0a0a0" />
              <Text style={styles.statChipText}>{feedback.helpfulCount} Helpful</Text>
           </View>
           <View style={[styles.statChip, feedback.reportCount > 0 && { borderColor: '#e50914' }]}>
              <Ionicons name="flag" size={16} color={feedback.reportCount > 0 ? "#e50914" : "#a0a0a0"} />
              <Text style={[styles.statChipText, feedback.reportCount > 0 && { color: '#e50914' }]}>{feedback.reportCount} Reports</Text>
           </View>
        </View>

        {/* Admin Reply Card */}
        {feedback.adminReply && (
           <View style={[styles.card, { borderColor: '#2196F3' }]}>
              <Text style={[styles.reviewHeader, { color: '#2196F3' }]}>Admin Response</Text>
              <Text style={styles.reviewFullText}>{feedback.adminReply}</Text>
              <Text style={styles.replyMeta}>
                 Replied by {feedback.repliedBy?.name || 'Admin'} on {new Date(feedback.adminReplyAt).toLocaleDateString()}
              </Text>
           </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionBtnsContainer}>
           {feedback.status === 'pending' && (
              <>
                 <TouchableOpacity style={[styles.btn, { backgroundColor: '#4CAF50' }]} onPress={() => updateStatus('approved')}>
                    <Text style={styles.btnText}>APPROVE</Text>
                 </TouchableOpacity>
                 <TouchableOpacity style={[styles.btnOutline, { borderColor: '#e50914' }]} onPress={() => setRejectModalVisible(true)}>
                    <Text style={[styles.btnOutlineText, { color: '#e50914' }]}>REJECT</Text>
                 </TouchableOpacity>
              </>
           )}

           <TouchableOpacity 
              style={[styles.btn, { backgroundColor: '#2196F3' }]} 
              onPress={() => navigation.navigate('AdminFeedbackReply', { feedbackId: feedback._id, existingReply: feedback.adminReply })}
           >
              <Text style={styles.btnText}>{feedback.adminReply ? 'EDIT REPLY' : 'ADD REPLY'}</Text>
           </TouchableOpacity>

           <TouchableOpacity style={[styles.btnOutline, { borderColor: '#e50914', marginTop: 24 }]} onPress={handleDelete}>
              <Text style={[styles.btnOutlineText, { color: '#e50914' }]}>DELETE FEEDBACK</Text>
           </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Reject Reason Modal */}
      <Modal visible={rejectModalVisible} transparent={true} animationType="fade">
         <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: 300 }]}>
               <Text style={styles.modalTitle}>Reject Feedback</Text>
               <TextInput
                  style={styles.reasonInput}
                  placeholder="Reason for rejection (optional)"
                  placeholderTextColor="#a0a0a0"
                  value={rejectionReason}
                  onChangeText={setRejectionReason}
               />
               <View style={styles.modalBtns}>
                  <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setRejectModalVisible(false)}>
                     <Text style={styles.modalBtnTextCancel}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.modalBtnReject} onPress={() => updateStatus('rejected', rejectionReason)}>
                     <Text style={styles.modalBtnTextReject}>Reject</Text>
                  </TouchableOpacity>
               </View>
            </View>
         </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingTop: 56, paddingBottom: 16,
    paddingHorizontal: 20, backgroundColor: '#1a1a2e', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)'
  },
  backBtn: { marginRight: 16 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 20, color: '#fff' },
  content: { paddingBottom: 40 },
  statusBanner: { width: '100%', paddingVertical: 12, alignItems: 'center' },
  statusBannerText: { fontFamily: 'CinzelBold', color: '#fff', fontSize: 14, letterSpacing: 2 },
  card: {
    backgroundColor: '#1a1a2e', borderRadius: 16, padding: 20, marginHorizontal: 20, marginTop: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  userRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { fontFamily: 'CinzelBold', fontSize: 20, color: '#fff' },
  userInfo: { flex: 1 },
  userName: { fontFamily: 'CinzelBold', fontSize: 16, color: '#fff' },
  userEmail: { fontFamily: 'CinzelRegular', fontSize: 13, color: '#a0a0a0', marginTop: 2 },
  anonBadge: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  anonBadgeText: { fontFamily: 'CinzelRegular', fontSize: 10, color: '#a0a0a0' },
  dateText: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginTop: 8, textAlign: 'right' },
  ratingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  starsLargeRow: { flexDirection: 'row', gap: 4 },
  ratingNumber: { fontFamily: 'CinzelBold', fontSize: 24, color: '#e50914' },
  typeBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  typeText: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', textTransform: 'uppercase' },
  movieRow: { flexDirection: 'row', alignItems: 'center' },
  movieTitle: { fontFamily: 'CinzelBold', fontSize: 16, color: '#fff' },
  movieGenre: { fontFamily: 'CinzelRegular', fontSize: 13, color: '#a0a0a0', marginTop: 2 },
  reviewHeader: { fontFamily: 'CinzelBold', fontSize: 14, color: '#e50914', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
  reviewFullText: { fontFamily: 'CinzelRegular', fontSize: 15, color: '#fff', lineHeight: 24 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 16, gap: 12 },
  statChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a2e', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  statChipText: { fontFamily: 'CinzelRegular', fontSize: 13, color: '#a0a0a0' },
  replyMeta: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginTop: 16, fontStyle: 'italic' },
  actionBtnsContainer: { paddingHorizontal: 20, marginTop: 24, gap: 12 },
  btn: { borderRadius: 12, padding: 16, alignItems: 'center' },
  btnText: { fontFamily: 'CinzelBold', color: '#fff', fontSize: 15, letterSpacing: 1 },
  btnOutline: { borderWidth: 1, borderRadius: 12, padding: 16, alignItems: 'center' },
  btnOutlineText: { fontFamily: 'CinzelBold', fontSize: 15, letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1a1a2e', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#fff' },
  reasonInput: { backgroundColor: '#0a0a1a', color: '#fff', borderRadius: 8, padding: 12, fontFamily: 'CinzelRegular', marginTop: 16, marginBottom: 20 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalBtnCancel: { flex: 1, borderWidth: 1, borderColor: '#fff', borderRadius: 8, padding: 12, alignItems: 'center' },
  modalBtnTextCancel: { color: '#fff', fontFamily: 'CinzelBold' },
  modalBtnReject: { flex: 1, backgroundColor: '#e50914', borderRadius: 8, padding: 12, alignItems: 'center' },
  modalBtnTextReject: { color: '#fff', fontFamily: 'CinzelBold' }
});
