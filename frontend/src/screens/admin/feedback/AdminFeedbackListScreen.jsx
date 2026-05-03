import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert, Modal, TextInput, RefreshControl, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../../services/api';

export default function AdminFeedbackListScreen({ navigation, route }) {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const initialStatus = route.params?.status || 'All';
  const [filterStatus, setFilterStatus] = useState(initialStatus);
  const [filterType, setFilterType] = useState('All');
  const [filterRating, setFilterRating] = useState('All');

  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [selectedFeedbackId, setSelectedFeedbackId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchFeedbacks = async () => {
    try {
      let url = '/feedback?';
      if (filterStatus !== 'All') url += `status=${filterStatus}&`;
      if (filterType !== 'All') url += `feedbackType=${filterType}&`;
      if (filterRating !== 'All') url += `rating=${filterRating}&`;
      
      const res = await API.get(url);
      setFeedbacks(res.data.data || []);
    } catch (error) {
      Alert.alert('Error', 'Failed to load feedbacks');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchFeedbacks();
    }, [filterStatus, filterType, filterRating])
  );

  const updateStatus = async (id, status, reason = '') => {
    try {
      await API.put(`/feedback/${id}/status`, { status, rejectionReason: reason });
      fetchFeedbacks();
      if (status === 'rejected') {
        setRejectModalVisible(false);
        setRejectionReason('');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete', 'Delete this feedback permanently?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await API.delete(`/feedback/${id}`);
            fetchFeedbacks();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete');
          }
      }}
    ]);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return '#4CAF50';
      case 'rejected': return '#e50914';
      default: return '#FFC107';
    }
  };

  const renderItem = ({ item }) => {
    const isPending = item.status === 'pending';
    const isApproved = item.status === 'approved';
    const isRejected = item.status === 'rejected';
    
    // Simple avatar color logic
    const avatarColor = ['#e50914', '#2196F3', '#4CAF50', '#FF9800', '#9C27B0'][
      (item.user?.name?.charCodeAt(0) || 0) % 5
    ];

    return (
      <View style={styles.card}>
        {/* Top Row */}
        <View style={styles.topRow}>
          <View style={styles.userInfoRow}>
             <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
                <Text style={styles.avatarText}>
                  {item.user?.name ? item.user.name.charAt(0).toUpperCase() : '?'}
                </Text>
             </View>
             <View>
                <Text style={styles.userName}>{item.user?.name || 'Unknown'}</Text>
                <Text style={styles.userEmail}>{item.user?.email || 'No email'}</Text>
             </View>
          </View>
          <Text style={styles.dateText}>{new Date(item.createdAt).toLocaleDateString()}</Text>
        </View>

        {/* Rating and Type Row */}
        <View style={styles.ratingTypeRow}>
          <View style={styles.starsRow}>
             {Array.from({length: 5}).map((_, i) => (
                <Ionicons key={i} name="star" size={14} color={i < item.rating ? "#e50914" : "#333"} />
             ))}
          </View>
          <View style={styles.typeBadge}>
             <Text style={styles.typeText}>{item.feedbackType}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
             <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
          </View>
        </View>

        {/* Movie Row */}
        {item.movie && (
          <View style={styles.movieRow}>
            <Ionicons name="film" size={14} color="#e50914" />
            <Text style={styles.movieTitle}>{item.movie.title}</Text>
          </View>
        )}

        {/* Review Preview */}
        <Text style={styles.reviewText} numberOfLines={2}>{item.review}</Text>

        {/* Admin Reply Indicator */}
        {item.adminReply && (
          <View style={styles.repliedRow}>
             <View style={styles.greenDot} />
             <Text style={styles.repliedText}>Replied</Text>
          </View>
        )}

        {/* Action Buttons Row */}
        <View style={styles.actionsRow}>
           {(isPending || isRejected) && (
              <TouchableOpacity style={[styles.actionBtn, { borderColor: '#4CAF50' }]} onPress={() => updateStatus(item._id, 'approved')}>
                 <Ionicons name="checkmark" size={16} color="#4CAF50" />
                 <Text style={[styles.actionText, { color: '#4CAF50' }]}>Approve</Text>
              </TouchableOpacity>
           )}
           {(isPending || isApproved) && (
              <TouchableOpacity style={[styles.actionBtn, { borderColor: '#e50914' }]} onPress={() => {
                 setSelectedFeedbackId(item._id);
                 setRejectModalVisible(true);
              }}>
                 <Ionicons name="close" size={16} color="#e50914" />
                 <Text style={[styles.actionText, { color: '#e50914' }]}>Reject</Text>
              </TouchableOpacity>
           )}
           <TouchableOpacity style={[styles.actionBtn, { borderColor: '#2196F3' }]} onPress={() => navigation.navigate('AdminFeedbackReply', { feedbackId: item._id, existingReply: item.adminReply })}>
                 <Ionicons name="chatbubble" size={16} color="#2196F3" />
                 <Text style={[styles.actionText, { color: '#2196F3' }]}>Reply</Text>
           </TouchableOpacity>
           <View style={{ flex: 1 }} />
           <TouchableOpacity style={styles.iconBtn} onPress={() => handleDelete(item._id)}>
              <Ionicons name="trash" size={20} color="#e50914" />
           </TouchableOpacity>
           <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('AdminFeedbackDetail', { feedbackId: item._id })}>
              <Ionicons name="chevron-forward" size={20} color="#fff" />
           </TouchableOpacity>
        </View>
      </View>
    );
  };

  const FilterModal = () => (
    <Modal visible={showFilters} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filters</Text>
            <TouchableOpacity onPress={() => setShowFilters(false)}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.filterLabel}>Status</Text>
          <View style={styles.filterRow}>
            {['All', 'pending', 'approved', 'rejected'].map(st => (
               <TouchableOpacity key={st} style={[styles.filterChip, filterStatus === st && styles.filterChipActive]} onPress={() => setFilterStatus(st)}>
                  <Text style={[styles.filterChipText, filterStatus === st && styles.filterChipTextActive]}>{st}</Text>
               </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterLabel}>Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRowScroll}>
            {['All', 'general', 'movie', 'hall', 'booking', 'app'].map(type => (
               <TouchableOpacity key={type} style={[styles.filterChip, filterType === type && styles.filterChipActive]} onPress={() => setFilterType(type)}>
                  <Text style={[styles.filterChipText, filterType === type && styles.filterChipTextActive]}>{type}</Text>
               </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.filterLabel}>Rating</Text>
          <View style={styles.filterRow}>
            {['All', '5', '4', '3', '2', '1'].map(rt => (
               <TouchableOpacity key={rt} style={[styles.filterChip, filterRating === rt && styles.filterChipActive]} onPress={() => setFilterRating(rt)}>
                  <Text style={[styles.filterChipText, filterRating === rt && styles.filterChipTextActive]}>{rt === 'All' ? 'All' : `${rt}★`}</Text>
               </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.applyBtn} onPress={() => setShowFilters(false)}>
            <Text style={styles.applyBtnText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Feedback</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={() => setShowFilters(true)}>
          <Ionicons name="filter" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Active Filter Chips */}
      <View style={styles.activeFiltersContainer}>
         <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filterStatus !== 'All' && (
              <View style={styles.activeChip}>
                 <Text style={styles.activeChipText}>{filterStatus}</Text>
                 <TouchableOpacity onPress={() => setFilterStatus('All')}><Ionicons name="close" size={14} color="#fff" /></TouchableOpacity>
              </View>
            )}
            {filterType !== 'All' && (
              <View style={styles.activeChip}>
                 <Text style={styles.activeChipText}>{filterType}</Text>
                 <TouchableOpacity onPress={() => setFilterType('All')}><Ionicons name="close" size={14} color="#fff" /></TouchableOpacity>
              </View>
            )}
            {filterRating !== 'All' && (
              <View style={styles.activeChip}>
                 <Text style={styles.activeChipText}>{filterRating}★</Text>
                 <TouchableOpacity onPress={() => setFilterRating('All')}><Ionicons name="close" size={14} color="#fff" /></TouchableOpacity>
              </View>
            )}
         </ScrollView>
      </View>

      <FlatList
        data={feedbacks}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchFeedbacks(); }} tintColor="#e50914" />}
      />

      <FilterModal />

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
                  <TouchableOpacity style={styles.modalBtnReject} onPress={() => updateStatus(selectedFeedbackId, 'rejected', rejectionReason)}>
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
  header: {
    flexDirection: 'row', alignItems: 'center', paddingTop: 56, paddingBottom: 16,
    paddingHorizontal: 20, backgroundColor: '#1a1a2e', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)'
  },
  backBtn: { marginRight: 16 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 20, color: '#fff' },
  activeFiltersContainer: { paddingHorizontal: 20, paddingVertical: 10 },
  activeChip: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#e50914', borderRadius: 12,
    paddingHorizontal: 10, paddingVertical: 4, marginRight: 8, gap: 4
  },
  activeChipText: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#fff', textTransform: 'capitalize' },
  listContent: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: '#1a1a2e', borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  userInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontFamily: 'CinzelBold', fontSize: 16, color: '#fff' },
  userName: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff' },
  userEmail: { fontFamily: 'CinzelRegular', fontSize: 11, color: '#a0a0a0' },
  dateText: { fontFamily: 'CinzelRegular', fontSize: 11, color: '#a0a0a0' },
  ratingTypeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, marginBottom: 8 },
  starsRow: { flexDirection: 'row', gap: 2 },
  typeBadge: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  typeText: { fontFamily: 'CinzelRegular', fontSize: 10, color: '#a0a0a0', textTransform: 'uppercase' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontFamily: 'CinzelBold', fontSize: 10, color: '#fff' },
  movieRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  movieTitle: { fontFamily: 'CinzelBold', fontSize: 13, color: '#e50914' },
  reviewText: { fontFamily: 'CinzelRegular', fontSize: 13, color: '#fff', lineHeight: 20 },
  repliedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  greenDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4CAF50' },
  repliedText: { fontFamily: 'CinzelRegular', fontSize: 11, color: '#4CAF50' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6 },
  actionText: { fontFamily: 'CinzelBold', fontSize: 12 },
  iconBtn: { padding: 4, marginLeft: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1a1a2e', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#fff' },
  filterLabel: { fontFamily: 'CinzelBold', fontSize: 14, color: '#a0a0a0', marginBottom: 10, marginTop: 10 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  filterRowScroll: { flexDirection: 'row', marginBottom: 10 },
  filterChip: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, marginRight: 10 },
  filterChipActive: { backgroundColor: '#e50914', borderColor: '#e50914' },
  filterChipText: { fontFamily: 'CinzelRegular', fontSize: 13, color: '#a0a0a0', textTransform: 'capitalize' },
  filterChipTextActive: { color: '#fff' },
  applyBtn: { backgroundColor: '#e50914', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 30 },
  applyBtnText: { fontFamily: 'CinzelBold', fontSize: 16, color: '#fff' },
  reasonInput: { backgroundColor: '#0a0a1a', color: '#fff', borderRadius: 8, padding: 12, fontFamily: 'CinzelRegular', marginTop: 16, marginBottom: 20 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalBtnCancel: { flex: 1, borderWidth: 1, borderColor: '#fff', borderRadius: 8, padding: 12, alignItems: 'center' },
  modalBtnTextCancel: { color: '#fff', fontFamily: 'CinzelBold' },
  modalBtnReject: { flex: 1, backgroundColor: '#e50914', borderRadius: 8, padding: 12, alignItems: 'center' },
  modalBtnTextReject: { color: '#fff', fontFamily: 'CinzelBold' }
});
