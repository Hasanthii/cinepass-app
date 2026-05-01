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

const MyBookingsScreen = ({ navigation }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');

  const filters = ['All', 'Pending', 'Confirmed', 'Cancelled', 'Completed'];

  const fetchBookings = async () => {
    try {
      const response = await API.get('/bookings/my');
      if (response.data.success) {
        setBookings(response.data.data);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to fetch your bookings');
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

  const handleRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const handleCancelBooking = (bookingId) => {
    Alert.prompt(
      "Cancel Booking",
      "Are you sure you want to cancel? Please provide a reason:",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Confirm Cancellation", 
          style: "destructive",
          onPress: async (reason) => {
            if (!reason) {
              Alert.alert("Required", "Please provide a reason for cancellation");
              return;
            }
            try {
              const res = await API.put(`/bookings/${bookingId}/cancel`, { cancellationReason: reason });
              if (res.data.success) {
                Alert.alert("Success", "Booking cancelled successfully");
                fetchBookings();
              }
            } catch (err) {
              Alert.alert("Error", err.response?.data?.message || "Failed to cancel booking");
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return '#4CAF50';
      case 'pending': return '#FFC107';
      case 'cancelled': return '#e50914';
      case 'completed': return '#a0a0a0';
      default: return '#a0a0a0';
    }
  };

  const filteredBookings = activeFilter === 'All' 
    ? bookings 
    : bookings.filter(b => b.bookingStatus.toLowerCase() === activeFilter.toLowerCase());

  const renderBookingItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.bookingCard}
      onPress={() => navigation.navigate('BookingDetail', { bookingId: item._id })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.movieTitle}>{item.movie?.title || 'Unknown Movie'}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.bookingStatus) }]}>
          <Text style={styles.statusText}>{item.bookingStatus.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={styles.bookingNumber}>#{item.bookingNumber}</Text>

      <View style={styles.detailRow}>
        <Ionicons name="calendar-outline" size={14} color="#a0a0a0" />
        <Text style={styles.detailText}>
          {new Date(item.showtime?.date).toLocaleDateString()} • {item.showtime?.startTime}
        </Text>
      </View>

      <View style={styles.detailRow}>
        <Ionicons name="location-outline" size={14} color="#a0a0a0" />
        <Text style={styles.detailText}>{item.hall?.name} ({item.hall?.type})</Text>
      </View>

      <View style={styles.seatsContainer}>
        {item.seatCodes.map((code, idx) => (
          <View key={idx} style={styles.seatPill}>
            <Text style={styles.seatPillText}>{code}</Text>
          </View>
        ))}
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.totalAmount}>${item.totalAmount}</Text>
        <View style={styles.footerActions}>
          {(item.bookingStatus === 'pending' || item.bookingStatus === 'confirmed') && (
            <TouchableOpacity 
              style={styles.cancelBtn}
              onPress={() => handleCancelBooking(item._id)}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}
          <Ionicons name="chevron-forward" size={20} color="#a0a0a0" />
        </View>
      </View>
    </TouchableOpacity>
  );

  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="ticket-outline" size={80} color="rgba(255,255,255,0.1)" />
      <Text style={styles.emptyTitle}>No bookings yet</Text>
      <Text style={styles.emptySubtitle}>Book your first movie and start your cinematic journey!</Text>
      <TouchableOpacity 
        style={styles.browseBtn}
        onPress={() => navigation.navigate('Bookings')}
      >
        <Text style={styles.browseBtnText}>BROWSE MOVIES</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#e50914" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <TouchableOpacity>
          <Ionicons name="filter-outline" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filters}
          keyExtractor={item => item}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[
                styles.filterTab,
                activeFilter === item && styles.activeFilterTab
              ]}
              onPress={() => setActiveFilter(item)}
            >
              <Text style={[
                styles.filterTabText,
                activeFilter === item && styles.activeFilterTabText
              ]}>{item}</Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.filterList}
        />
      </View>

      <FlatList
        data={filteredBookings}
        keyExtractor={item => item._id}
        renderItem={renderBookingItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#e50914" />
        }
        ListEmptyComponent={EmptyState}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0a0a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 15,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontFamily: 'CinzelBold',
  },
  filterContainer: {
    paddingVertical: 10,
  },
  filterList: {
    paddingHorizontal: 15,
  },
  filterTab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginHorizontal: 5,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeFilterTab: {
    borderBottomColor: '#e50914',
  },
  filterTabText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 14,
  },
  activeFilterTabText: {
    color: 'white',
    fontFamily: 'CinzelBold',
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  bookingCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  movieTitle: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'CinzelBold',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  bookingNumber: {
    color: '#a0a0a0',
    fontSize: 12,
    fontFamily: 'CinzelRegular',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    marginLeft: 8,
  },
  seatsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    marginBottom: 10,
  },
  seatPill: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 6,
  },
  seatPillText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'CinzelRegular',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 12,
  },
  totalAmount: {
    color: '#e50914',
    fontSize: 18,
    fontFamily: 'CinzelBold',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e50914',
    marginRight: 10,
  },
  cancelBtnText: {
    color: '#e50914',
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    color: 'white',
    fontSize: 20,
    fontFamily: 'CinzelBold',
    marginTop: 20,
  },
  emptySubtitle: {
    color: '#a0a0a0',
    fontSize: 14,
    fontFamily: 'CinzelRegular',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  browseBtn: {
    backgroundColor: '#e50914',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 12,
  },
  browseBtnText: {
    color: 'white',
    fontFamily: 'CinzelBold',
    fontSize: 14,
  },
});

export default MyBookingsScreen;
