import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  primary: '#e50914',
  text: '#ffffff',
  muted: '#a0a0a0',
  border: 'rgba(255,255,255,0.1)',
  pending: '#FFC107',
  confirmed: '#4CAF50',
  cancelled: '#e50914',
  completed: '#9E9E9E',
};

const TABS = ['All', 'Pending', 'Confirmed', 'Cancelled', 'Completed'];

export default function MyBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('All');

  const fetchBookings = async () => {
    try {
      const res = await API.get('/bookings/my');
      if (res.data.success) {
        setBookings(res.data.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const handleCancelBooking = (id) => {
    Alert.prompt(
      'Cancel Booking',
      'Please enter a reason for cancellation:',
      [
        { text: 'Back', style: 'cancel' },
        {
          text: 'Confirm Cancel',
          onPress: async (reason) => {
            if (!reason) {
              Alert.alert('Error', 'Cancellation reason is required');
              return;
            }
            try {
              const res = await API.put(`/bookings/${id}/cancel`, { cancellationReason: reason });
              if (res.data.success) {
                Alert.alert('Success', 'Booking cancelled successfully');
                fetchBookings();
              }
            } catch (error) {
              Alert.alert('Error', error.response?.data?.message || 'Failed to cancel booking');
            }
          },
          style: 'destructive',
        },
      ],
      'plain-text'
    );
  };

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'All') return true;
    return b.bookingStatus.toLowerCase() === activeTab.toLowerCase();
  });

  const renderBookingItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.bookingCard}
      onPress={() => navigation.navigate('BookingDetail', { bookingId: item._id })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.movieTitle} numberOfLines={1}>{item.movie?.title}</Text>
        <StatusBadge status={item.bookingStatus} />
      </View>
      
      <Text style={styles.bookingNumber}>#{item.bookingNumber}</Text>

      <View style={styles.detailRow}>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={14} color={COLORS.muted} />
          <Text style={styles.detailText}>{new Date(item.showtime?.date).toLocaleDateString()}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={14} color={COLORS.muted} />
          <Text style={styles.detailText}>{item.showtime?.startTime}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="videocam-outline" size={14} color={COLORS.muted} />
          <Text style={styles.detailText}>{item.hall?.name}</Text>
        </View>
      </View>

      <View style={styles.seatRow}>
        <Text style={styles.seatLabel}>Seats: </Text>
        {item.seatCodes.map((code, idx) => (
          <View key={idx} style={styles.seatPill}>
            <Text style={styles.seatPillText}>{code}</Text>
          </View>
        ))}
      </View>

      <View style={styles.cardFooter}>
        <View>
          <Text style={styles.amountLabel}>Total Amount</Text>
          <Text style={styles.amountValue}>${item.totalAmount}</Text>
        </View>
        
        <View style={styles.footerActions}>
          {(item.bookingStatus === 'pending' || item.bookingStatus === 'confirmed') && (
            <TouchableOpacity 
              style={styles.cancelBtn}
              onPress={() => handleCancelBooking(item._id)}
            >
              <Text style={styles.cancelBtnText}>CANCEL</Text>
            </TouchableOpacity>
          )}
          <Ionicons name="chevron-forward" size={24} color={COLORS.muted} />
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <TouchableOpacity style={styles.filterBtn}>
          <Ionicons name="funnel-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {TABS.map((tab) => (
            <TouchableOpacity 
              key={tab} 
              onPress={() => setActiveTab(tab)}
              style={[styles.tab, activeTab === tab && styles.activeTab]}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredBookings}
        keyExtractor={(item) => item._id}
        renderItem={renderBookingItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="ticket-outline" size={80} color={COLORS.muted} />
            <Text style={styles.emptyTitle}>No bookings yet</Text>
            <Text style={styles.emptySubtitle}>Book your first movie now!</Text>
            <TouchableOpacity 
              style={styles.browseBtn}
              onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
            >
              <Text style={styles.browseBtnText}>BROWSE MOVIES</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function StatusBadge({ status }) {
  const color = COLORS[status.toLowerCase()] || COLORS.muted;
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{status.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  filterBtn: {
    padding: 4,
  },
  tabContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginHorizontal: 4,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    color: COLORS.muted,
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  activeTabText: {
    color: COLORS.primary,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  bookingCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  movieTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontFamily: 'CinzelBold',
    flex: 1,
    marginRight: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: COLORS.text,
    fontSize: 9,
    fontFamily: 'CinzelBold',
  },
  bookingNumber: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
  },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
  },
  seatLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  seatPill: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  seatPillText: {
    color: COLORS.text,
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  amountLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
    marginBottom: 2,
  },
  amountValue: {
    color: COLORS.primary,
    fontSize: 18,
    fontFamily: 'CinzelBold',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cancelBtnText: {
    color: COLORS.primary,
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  emptyContainer: {
    marginTop: 80,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontFamily: 'CinzelBold',
    marginTop: 20,
  },
  emptySubtitle: {
    color: COLORS.muted,
    fontSize: 14,
    fontFamily: 'CinzelRegular',
    marginTop: 8,
    textAlign: 'center',
    marginBottom: 24,
  },
  browseBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  browseBtnText: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
});
