import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../../../services/api';

export default function AdminFeedbackDashboard({ navigation }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await API.get('/feedback/stats');
      setStats(res.data.data);
    } catch (error) {
      console.log('Error fetching feedback stats', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [])
  );

  if (loading || !stats) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#e50914" />
      </View>
    );
  }

  const avgRatingColor = stats.averageRating < 3 ? '#FFC107' : stats.averageRating >= 4 ? '#4CAF50' : '#fff';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Feedback Management</Text>
          <Text style={styles.headerSubtitle}>Review and manage user feedback</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Stats Grid */}
        <View style={styles.grid}>
          <View style={styles.statCard}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(33,150,243,0.2)' }]}>
              <Ionicons name="chatbubbles" size={20} color="#2196F3" />
            </View>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Reviews</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,193,7,0.2)' }]}>
              <Ionicons name="star" size={20} color="#FFC107" />
            </View>
            <Text style={[styles.statValue, { color: avgRatingColor }]}>{stats.averageRating}</Text>
            <Text style={styles.statLabel}>Avg Rating</Text>
          </View>

          <TouchableOpacity 
            style={styles.statCard}
            onPress={() => navigation.navigate('AdminFeedbackList', { status: 'pending' })}
          >
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,193,7,0.2)' }]}>
              <Ionicons name="time" size={20} color="#FFC107" />
              {stats.pending > 0 && <View style={styles.badgeIndicator} />}
            </View>
            <Text style={[styles.statValue, { color: '#FFC107' }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </TouchableOpacity>

          <View style={styles.statCard}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(76,175,80,0.2)' }]}>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
            </View>
            <Text style={[styles.statValue, { color: '#4CAF50' }]}>{stats.approved}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
        </View>

        {/* Rating Distribution */}
        <Text style={styles.sectionTitle}>Rating Distribution</Text>
        <View style={styles.distributionCard}>
          {[5, 4, 3, 2, 1].map(star => {
            const count = stats.ratingDistribution[star] || 0;
            const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
            return (
              <View key={star} style={styles.distRow}>
                <Text style={styles.distLabel}>{star} ★</Text>
                <View style={styles.barContainer}>
                  <View style={[styles.barFill, { width: `${percentage}%` }]} />
                </View>
                <Text style={styles.distPercent}>{Math.round(percentage)}%</Text>
              </View>
            );
          })}
        </View>

        {/* Feedback Type Breakdown */}
        <Text style={styles.sectionTitle}>Feedback by Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
          {Object.entries(stats.byType).map(([type, count]) => {
            const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
            return (
              <View key={type} style={styles.typeCard}>
                <Text style={styles.typeCardTitle}>{type.charAt(0).toUpperCase() + type.slice(1)}</Text>
                <Text style={styles.typeCardCount}>{count}</Text>
                <View style={styles.typeBarContainer}>
                  <View style={[styles.typeBarFill, { width: `${percentage}%` }]} />
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Quick Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity 
            style={styles.pendingBtn}
            onPress={() => navigation.navigate('AdminFeedbackList', { status: 'pending' })}
          >
            <Text style={styles.pendingBtnText}>View Pending</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.viewAllBtn}
            onPress={() => navigation.navigate('AdminFeedbackList')}
          >
            <Text style={styles.viewAllBtnText}>View All</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Feedback Preview */}
        <Text style={styles.sectionTitle}>Recent Submissions</Text>
        {stats.recentFeedback?.map(item => (
          <View key={item._id} style={styles.recentCard}>
            <View style={styles.recentTop}>
              <Text style={styles.recentUser}>{item.user?.name || 'Anonymous'}</Text>
              <View style={styles.starsRow}>
                 {Array.from({length: item.rating}).map((_, i) => (
                    <Ionicons key={i} name="star" size={12} color="#e50914" />
                 ))}
              </View>
            </View>
            <Text style={styles.recentReview} numberOfLines={1}>
              {item.review.substring(0, 50)}...
            </Text>
          </View>
        ))}
        
        <TouchableOpacity onPress={() => navigation.navigate('AdminFeedbackList')}>
          <Text style={styles.viewAllLink}>View All</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingTop: 56, paddingBottom: 20,
    paddingHorizontal: 20, backgroundColor: '#1a1a2e', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)'
  },
  backBtn: { marginRight: 16 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 20, color: '#fff' },
  headerSubtitle: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginTop: 2 },
  content: { padding: 20, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  statCard: {
    width: '48%', backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 12
  },
  badgeIndicator: {
    position: 'absolute', top: 0, right: 0, width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFC107'
  },
  statValue: { fontFamily: 'CinzelBold', fontSize: 28, color: '#fff' },
  statLabel: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginTop: 4 },
  sectionTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#fff', marginBottom: 12, marginTop: 8 },
  distributionCard: {
    backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 24,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  distRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  distLabel: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', width: 30 },
  barContainer: { flex: 1, height: 8, backgroundColor: '#0a0a1a', borderRadius: 4, marginHorizontal: 12 },
  barFill: { height: '100%', backgroundColor: '#e50914', borderRadius: 4 },
  distPercent: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', width: 35, textAlign: 'right' },
  typeScroll: { marginBottom: 24 },
  typeCard: {
    backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginRight: 12, width: 120,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  typeCardTitle: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff', marginBottom: 8 },
  typeCardCount: { fontFamily: 'CinzelRegular', fontSize: 24, color: '#e50914', marginBottom: 8 },
  typeBarContainer: { height: 4, backgroundColor: '#0a0a1a', borderRadius: 2 },
  typeBarFill: { height: '100%', backgroundColor: '#e50914', borderRadius: 2 },
  actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  pendingBtn: {
    flex: 1, backgroundColor: '#FFC107', padding: 14, borderRadius: 10, alignItems: 'center'
  },
  pendingBtnText: { fontFamily: 'CinzelBold', color: '#000', fontSize: 14 },
  viewAllBtn: {
    flex: 1, borderWidth: 1, borderColor: '#fff', padding: 14, borderRadius: 10, alignItems: 'center'
  },
  viewAllBtnText: { fontFamily: 'CinzelBold', color: '#fff', fontSize: 14 },
  recentCard: {
    backgroundColor: '#1a1a2e', padding: 12, borderRadius: 10, marginBottom: 8,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  recentTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  recentUser: { fontFamily: 'CinzelBold', color: '#fff', fontSize: 13 },
  starsRow: { flexDirection: 'row', gap: 2 },
  recentReview: { fontFamily: 'CinzelRegular', color: '#a0a0a0', fontSize: 12 },
  viewAllLink: { fontFamily: 'CinzelBold', color: '#e50914', fontSize: 14, textAlign: 'center', marginTop: 8 }
});
