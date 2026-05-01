import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';

const AdminBookingsScreen = ({ navigation }) => {
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total: 0, confirmed: 0, pending: 0, cancelled: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');

  const filters = ['All', 'Pending', 'Confirmed', 'Cancelled', 'Completed'];

  const fetchAllBookings = async () => {
    try {
      const response = await API.get('/bookings');
      if (response.data.success) {
        const data = response.data.data;
        setBookings(data);
        
        // Calculate stats
        const newStats = data.reduce((acc, b) => {
          acc.total++;
          acc[b.bookingStatus]++;
          if (b.paymentStatus === 'paid') acc.revenue += b.totalAmount;
          return acc;
        }, { total: 0, confirmed: 0, pending: 0, cancelled: 0, completed: 0, revenue: 0 });
        setStats(newStats);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to fetch all bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAllBookings();
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAllBookings();
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      const res = await API.put(`/bookings/${id}/status`, { bookingStatus: status });
      if (res.data.success) {
        Alert.alert("Updated", `Booking marked as ${status}`);
        fetchAllBookings();
      }
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Update failed");
    }
  };

  const handleDelete = (id) => {
    Alert.alert(
      "Confirm Delete",
      "Are you sure? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              const res = await API.delete(`/bookings/${id}`);
              if (res.data.success) {
                Alert.alert("Deleted", "Booking removed");
                fetchAllBookings();
              }
            } catch (err) {
              Alert.alert("Error", err.response?.data?.message || "Delete failed");
            }
          }
        }
      ]
    );
  };

  const filteredBookings = activeFilter === 'All' 
    ? bookings 
    : bookings.filter(b => b.bookingStatus.toLowerCase() === activeFilter.toLowerCase());

  const StatCard = ({ label, value, color }) => (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: color || 'white' }]}>{value}</Text>
    </View>
  );

  const renderItem = ({ item }) => (
    <View style={styles.bookingItem}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemRef}>#{item.bookingNumber}</Text>
        <View style={[styles.statusBadge, { backgroundColor: item.bookingStatus === 'confirmed' ? '#4CAF50' : item.bookingStatus === 'pending' ? '#FFC107' : '#e50914' }]}>
          <Text style={styles.statusText}>{item.bookingStatus.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={styles.userName}>{item.user?.name || 'Guest'} ({item.user?.email})</Text>
      <Text style={styles.itemMovie}>{item.movie?.title}</Text>
      <Text style={styles.itemDetails}>
        {item.hall?.name} • {item.showtime?.startTime} • {item.numberOfSeats} Seats
      </Text>

      <View style={styles.priceRow}>
        <Text style={styles.totalLabel}>Total: <Text style={styles.totalValue}>${item.totalAmount}</Text></Text>
        <View style={[styles.pBadge, { borderColor: item.paymentStatus === 'paid' ? '#4CAF50' : '#e50914' }]}>
          <Text style={[styles.pBadgeText, { color: item.paymentStatus === 'paid' ? '#4CAF50' : '#e50914' }]}>
            {item.paymentStatus.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        {item.bookingStatus === 'pending' && (
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: '#4CAF50' }]} 
            onPress={() => handleStatusUpdate(item._id, 'confirmed')}
          >
            <Ionicons name="checkmark" size={18} color="white" />
          </TouchableOpacity>
        )}
        {(item.bookingStatus === 'pending' || item.bookingStatus === 'confirmed') && (
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: '#e50914' }]} 
            onPress={() => handleStatusUpdate(item._id, 'cancelled')}
          >
            <Ionicons name="close" size={18} color="white" />
          </TouchableOpacity>
        )}
        {item.bookingStatus === 'pending' && (
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: '#333' }]} 
            onPress={() => handleDelete(item._id)}
          >
            <Ionicons name="trash-outline" size={18} color="white" />
          </TouchableOpacity>
        )}
        <TouchableOpacity 
          style={[styles.actionBtn, { backgroundColor: '#1a1a2e', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }]} 
          onPress={() => navigation.navigate('BookingDetail', { bookingId: item._id })}
        >
          <Ionicons name="eye-outline" size={18} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Bookings</Text>
        <Ionicons name="options-outline" size={24} color="white" />
      </View>

      <View style={styles.statsBar}>
        <StatCard label="Total" value={stats.total} />
        <StatCard label="Confirmed" value={stats.confirmed} color="#4CAF50" />
        <StatCard label="Pending" value={stats.pending} color="#FFC107" />
        <StatCard label="Revenue" value={`$${stats.revenue}`} color="#e50914" />
      </View>

      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filters}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[styles.filterTab, activeFilter === item && styles.activeTab]}
              onPress={() => setActiveFilter(item)}
            >
              <Text style={[styles.filterText, activeFilter === item && styles.activeText]}>{item}</Text>
            </TouchableOpacity>
          )}
          keyExtractor={i => i}
          contentContainerStyle={{ paddingHorizontal: 15 }}
        />
      </View>

      <FlatList
        data={filteredBookings}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#e50914" />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={60} color="#333" />
            <Text style={styles.emptyText}>No bookings matching filter</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  headerTitle: { color: 'white', fontSize: 20, fontFamily: 'CinzelBold' },
  statsBar: { flexDirection: 'row', paddingHorizontal: 15, marginBottom: 15 },
  statCard: { flex: 1, backgroundColor: '#1a1a2e', padding: 12, borderRadius: 12, marginHorizontal: 5, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  statLabel: { color: '#a0a0a0', fontSize: 9, fontFamily: 'CinzelBold', marginBottom: 5 },
  statValue: { color: 'white', fontSize: 14, fontFamily: 'CinzelBold' },
  filterContainer: { marginBottom: 15 },
  filterTab: { paddingHorizontal: 15, paddingVertical: 8, marginRight: 10, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)' },
  activeTab: { backgroundColor: '#e50914' },
  filterText: { color: '#a0a0a0', fontFamily: 'CinzelRegular', fontSize: 12 },
  activeText: { color: 'white', fontFamily: 'CinzelBold' },
  list: { padding: 15 },
  bookingItem: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 15, marginBottom: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  itemRef: { color: '#a0a0a0', fontSize: 12, fontFamily: 'CinzelBold' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  statusText: { color: 'white', fontSize: 9, fontFamily: 'CinzelBold' },
  userName: { color: 'white', fontSize: 14, fontFamily: 'CinzelBold', marginBottom: 2 },
  itemMovie: { color: '#e50914', fontSize: 14, fontFamily: 'CinzelBold', marginBottom: 4 },
  itemDetails: { color: '#a0a0a0', fontSize: 12, fontFamily: 'CinzelRegular', marginBottom: 10 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  totalLabel: { color: 'white', fontSize: 12, fontFamily: 'CinzelRegular' },
  totalValue: { color: 'white', fontSize: 16, fontFamily: 'CinzelBold' },
  pBadge: { borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  pBadgeText: { fontSize: 8, fontFamily: 'CinzelBold' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end' },
  actionBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  empty: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: '#a0a0a0', marginTop: 10, fontFamily: 'CinzelRegular' }
});

export default AdminBookingsScreen;
