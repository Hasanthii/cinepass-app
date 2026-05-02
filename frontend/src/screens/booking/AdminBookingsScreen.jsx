import React, { useState, useCallback, useMemo } from 'react';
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

export default function AdminBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('All');

  const fetchBookings = async () => {
    try {
      const res = await API.get('/bookings');
      if (res.data.success) {
        setBookings(res.data.data);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load bookings');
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

  const stats = useMemo(() => {
    const total = bookings.length;
    const confirmed = bookings.filter((b) => b.bookingStatus === 'confirmed').length;
    const pending = bookings.filter((b) => b.bookingStatus === 'pending').length;
    const cancelled = bookings.filter((b) => b.bookingStatus === 'cancelled').length;
    const revenue = bookings
      .filter((b) => b.paymentStatus === 'paid' || b.bookingStatus === 'confirmed' || b.bookingStatus === 'completed')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    return { total, confirmed, pending, cancelled, revenue };
  }, [bookings]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const updateStatus = async (id, status) => {
    try {
      const res = await API.put(`/bookings/${id}/status`, { bookingStatus: status });
      if (res.data.success) {
        Alert.alert('Success', `Booking updated to ${status}`);
        fetchBookings();
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update status');
    }
  };

  const deleteBooking = (id) => {
    Alert.alert(
      'Delete Booking',
      'Are you sure? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              const res = await API.delete(`/bookings/${id}`);
              if (res.data.success) {
                Alert.alert('Success', 'Booking deleted');
                fetchBookings();
              }
            } catch (error) {
              Alert.alert('Error', error.response?.data?.message || 'Failed to delete');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'All') return true;
    return b.bookingStatus.toLowerCase() === activeTab.toLowerCase();
  });

  const renderBookingItem = ({ item }) => (
    <View style={styles.bookingCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.bookingNumber}>#{item.bookingNumber}</Text>
          <Text style={styles.userName}>{item.user?.name}</Text>
          <Text style={styles.userEmail}>{item.user?.email}</Text>
        </View>
        <StatusBadge status={item.bookingStatus} />
      </View>

      <View style={styles.divider} />

      <Text style={styles.movieTitle}>{item.movie?.title}</Text>
      <View style={styles.infoRow}>
        <Ionicons name="calendar-outline" size={14} color={COLORS.muted} />
        <Text style={styles.infoText}>
          {new Date(item.showtime?.date).toLocaleDateString()} | {item.showtime?.startTime} | {item.hall?.name}
        </Text>
      </View>

      <View style={styles.infoRow}>
        <Ionicons name="people-outline" size={14} color={COLORS.muted} />
        <Text style={styles.infoText}>
          {item.numberOfSeats} Seats | {item.seatCodes.join(', ')}
        </Text>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.totalAmount}>${item.totalAmount}</Text>
        <View style={styles.actionButtons}>
          {item.bookingStatus === 'pending' && (
            <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={() => updateStatus(item._id, 'confirmed')}>
              <Ionicons name="checkmark" size={18} color="#fff" />
            </TouchableOpacity>
          )}
          {(item.bookingStatus === 'pending' || item.bookingStatus === 'confirmed') && (
            <TouchableOpacity style={[styles.actionBtn, styles.cancelBtn]} onPress={() => updateStatus(item._id, 'cancelled')}>
              <Ionicons name="close" size={18} color="#fff" />
            </TouchableOpacity>
          )}
          {item.bookingStatus === 'pending' && (
            <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => deleteBooking(item._id)}>
              <Ionicons name="trash-outline" size={18} color="#fff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            style={[styles.actionBtn, styles.viewBtn]} 
            onPress={() => navigation.navigate('BookingDetail', { bookingId: item._id })}
          >
            <Ionicons name="eye-outline" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Bookings</Text>
        <TouchableOpacity style={styles.backBtn}>
          <Ionicons name="funnel-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.statsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
          <StatCard label="Total" value={stats.total} />
          <StatCard label="Confirmed" value={stats.confirmed} color={COLORS.confirmed} />
          <StatCard label="Pending" value={stats.pending} color={COLORS.pending} />
          <StatCard label="Cancelled" value={stats.cancelled} color={COLORS.cancelled} />
          <StatCard label="Revenue" value={`$${stats.revenue}`} color={COLORS.primary} large />
        </ScrollView>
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
            <Text style={styles.emptyText}>No bookings found</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function StatCard({ label, value, color, large }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color && { color }, large && { fontSize: 18 }]}>{value}</Text>
    </View>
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
  },
  statsBar: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  statsScroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  statCard: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 100,
    alignItems: 'center',
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  statValue: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  tabContainer: {
    paddingVertical: 8,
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
    fontSize: 13,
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
    alignItems: 'flex-start',
  },
  bookingNumber: {
    color: COLORS.primary,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  userName: {
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'CinzelBold',
  },
  userEmail: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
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
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  movieTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'CinzelBold',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  infoText: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalAmount: {
    color: COLORS.primary,
    fontSize: 20,
    fontFamily: 'CinzelBold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtn: {
    backgroundColor: COLORS.confirmed,
  },
  cancelBtn: {
    backgroundColor: COLORS.cancelled,
  },
  deleteBtn: {
    backgroundColor: '#333',
  },
  viewBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
  },
});
