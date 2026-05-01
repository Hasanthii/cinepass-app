import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../../services/api';

export default function MyFeedbackScreen({ navigation }) {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMyFeedback = async () => {
    try {
      const res = await API.get('/feedback/my');
      setFeedbacks(res.data.data || []);
    } catch (error) {
      console.log('Error fetching my feedback', error);
      Alert.alert('Error', 'Failed to load your feedback');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMyFeedback();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchMyFeedback();
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Feedback', 'Delete this feedback? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await API.delete(`/feedback/${id}`);
            fetchMyFeedback();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete feedback');
          }
        }
      }
    ]);
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name="star"
          size={16}
          color={i <= rating ? '#e50914' : '#333'}
        />
      );
    }
    return <View style={styles.starsRow}>{stars}</View>;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return '#4CAF50';
      case 'rejected': return '#e50914';
      default: return '#FFC107'; // pending
    }
  };

  const renderFeedbackItem = ({ item }) => {
    const isPending = item.status === 'pending';

    return (
      <View style={styles.card}>
        {/* Top Row */}
        <View style={styles.cardTopRow}>
          {renderStars(item.rating)}
          <View style={styles.badgeRow}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{item.feedbackType}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Text style={styles.statusBadgeText}>
                {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
              </Text>
            </View>
          </View>
        </View>

        {/* Date */}
        <Text style={styles.dateText}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>

        {/* Content */}
        {item.movie && (
          <Text style={styles.movieTitle}>{item.movie.title}</Text>
        )}
        {!item.movie && (
          <Text style={styles.movieTitle}>General Feedback</Text>
        )}
        <Text style={styles.reviewText} numberOfLines={3}>
          {item.review}
        </Text>

        {/* Admin Reply */}
        {item.adminReply && (
          <View style={styles.replySection}>
            <Text style={styles.replyLabel}>CinePass Reply</Text>
            <Text style={styles.replyText} numberOfLines={2}>{item.adminReply}</Text>
          </View>
        )}

        {/* Helpful */}
        {item.helpfulCount > 0 && (
          <View style={styles.helpfulRow}>
            <Ionicons name="thumbs-up" size={12} color="#a0a0a0" />
            <Text style={styles.helpfulText}>{item.helpfulCount} found helpful</Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          {isPending && (
            <TouchableOpacity 
              style={styles.actionBtn}
              onPress={() => navigation.navigate('FeedbackForm', { existingFeedback: item })}
            >
              <Ionicons name="pencil" size={16} color="#a0a0a0" />
              <Text style={styles.actionBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
          <View style={{ flex: 1 }} />
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={() => handleDelete(item._id)}
          >
            <Ionicons name="trash" size={16} color="#e50914" />
            <Text style={[styles.actionBtnText, { color: '#e50914' }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const getStats = () => {
    const total = feedbacks.length;
    const pending = feedbacks.filter(f => f.status === 'pending').length;
    const avgRating = total > 0 ? (feedbacks.reduce((acc, f) => acc + f.rating, 0) / total).toFixed(1) : 0;
    return { total, pending, avgRating };
  };

  const stats = getStats();

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#e50914" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>My Feedback</Text>
          <Text style={styles.headerSubtitle}>Your submitted reviews</Text>
        </View>
      </View>

      {feedbacks.length > 0 && (
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
               <Text style={[styles.statValue, { color: '#e50914' }]}>{stats.avgRating}</Text>
               <Ionicons name="star" size={14} color="#e50914" />
            </View>
            <Text style={styles.statLabel}>Avg Rating</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#FFC107' }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </View>
      )}

      {feedbacks.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubble-outline" size={60} color="#a0a0a0" />
          <Text style={styles.emptyTitle}>No feedback yet</Text>
          <Text style={styles.emptySubtitle}>Share your CinePass experience!</Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => navigation.navigate('FeedbackForm')}
          >
            <Text style={styles.emptyBtnText}>SUBMIT FEEDBACK</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={feedbacks}
          keyExtractor={item => item._id}
          renderItem={renderFeedbackItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e50914" />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#1a1a2e',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backBtn: {
    marginRight: 16,
  },
  headerTitle: {
    fontFamily: 'CinzelBold',
    fontSize: 20,
    color: '#fff',
  },
  headerSubtitle: {
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    color: '#a0a0a0',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statValue: {
    fontFamily: 'CinzelBold',
    fontSize: 20,
    color: '#fff',
  },
  statLabel: {
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    color: '#a0a0a0',
    marginTop: 4,
  },
  listContent: {
    padding: 20,
    paddingTop: 0,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeBadgeText: {
    fontFamily: 'CinzelRegular',
    fontSize: 10,
    color: '#a0a0a0',
    textTransform: 'uppercase',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontFamily: 'CinzelBold',
    fontSize: 10,
    color: '#fff',
  },
  dateText: {
    fontFamily: 'CinzelRegular',
    fontSize: 11,
    color: '#a0a0a0',
    textAlign: 'right',
    marginTop: 8,
  },
  movieTitle: {
    fontFamily: 'CinzelBold',
    fontSize: 14,
    color: '#e50914',
    marginTop: 4,
    marginBottom: 4,
  },
  reviewText: {
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
  },
  replySection: {
    marginTop: 12,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: '#e50914',
  },
  replyLabel: {
    fontFamily: 'CinzelBold',
    fontSize: 11,
    color: '#e50914',
    marginBottom: 4,
  },
  replyText: {
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    color: '#a0a0a0',
  },
  helpfulRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 4,
  },
  helpfulText: {
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    color: '#a0a0a0',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 4,
  },
  actionBtnText: {
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    color: '#a0a0a0',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontFamily: 'CinzelBold',
    fontSize: 20,
    color: '#fff',
    marginTop: 16,
  },
  emptySubtitle: {
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    color: '#a0a0a0',
    marginTop: 8,
    textAlign: 'center',
  },
  emptyBtn: {
    backgroundColor: '#e50914',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  emptyBtnText: {
    fontFamily: 'CinzelBold',
    fontSize: 14,
    color: '#fff',
  }
});
