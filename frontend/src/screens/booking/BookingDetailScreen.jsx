import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Alert,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../services/api';

const BookingDetailScreen = ({ route, navigation }) => {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchBooking = async () => {
    try {
      const res = await API.get(`/bookings/${bookingId}`);
      if (res.data.success) {
        setBooking(res.data.data);
      }
    } catch (err) {
      Alert.alert("Error", "Failed to load booking details");
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  const handleCancel = () => {
    Alert.prompt(
      "Cancel Booking",
      "Are you sure? Please provide a reason:",
      [
        { text: "No", style: "cancel" },
        { 
          text: "Yes, Cancel", 
          style: "destructive",
          onPress: async (reason) => {
            if (!reason) return Alert.alert("Error", "Reason is required");
            try {
              const res = await API.put(`/bookings/${bookingId}/cancel`, { cancellationReason: reason });
              if (res.data.success) {
                Alert.alert("Success", "Booking cancelled");
                fetchBooking();
              }
            } catch (err) {
              Alert.alert("Error", "Failed to cancel");
            }
          }
        }
      ]
    );
  };

  const getBannerColor = (status) => {
    switch (status) {
      case 'confirmed': return '#4CAF50';
      case 'pending': return '#FFC107';
      case 'cancelled': return '#e50914';
      default: return '#1a1a2e';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#e50914" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Status Banner */}
      <View style={[styles.statusBanner, { backgroundColor: getBannerColor(booking.bookingStatus) }]}>
        <Text style={styles.statusText}>{booking.bookingStatus.toUpperCase()}</Text>
      </View>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Details</Text>
        <TouchableOpacity onPress={() => Alert.alert("Share", "Share feature coming soon")}>
          <Ionicons name="share-outline" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Booking Reference Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>BOOKING REFERENCE</Text>
          <Text style={styles.bookingNumber}>#{booking.bookingNumber}</Text>
          <View style={styles.qrPlaceholder}>
            <Ionicons name="qr-code-outline" size={80} color="#1a1a2e" />
            <Text style={styles.qrText}>CP-REF-{booking._id.slice(-6).toUpperCase()}</Text>
          </View>
        </View>

        {/* Movie Details Card */}
        <View style={styles.card}>
          <View style={styles.movieRow}>
            <View style={styles.posterPlaceholder}>
              <Ionicons name="film-outline" size={40} color="#a0a0a0" />
            </View>
            <View style={styles.movieInfo}>
              <Text style={styles.movieTitle}>{booking.movie.title}</Text>
              <View style={styles.badgeRow}>
                <View style={styles.badge}><Text style={styles.badgeText}>{booking.movie.rating || 'UA'}</Text></View>
                <View style={styles.badge}><Text style={styles.badgeText}>{booking.movie.language || 'English'}</Text></View>
              </View>
              <Text style={styles.movieMeta}>{booking.movie.duration} mins • {booking.movie.genre?.join(', ')}</Text>
            </View>
          </View>
        </View>

        {/* Show Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>SHOWTIME & VENUE</Text>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={18} color="#e50914" />
            <Text style={styles.detailValue}>{new Date(booking.showtime.date).toDateString()}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={18} color="#e50914" />
            <Text style={styles.detailValue}>{booking.showtime.startTime}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={18} color="#e50914" />
            <Text style={styles.detailValue}>{booking.hall.name} • {booking.hall.type}</Text>
          </View>
        </View>

        {/* Seat Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>SEAT SELECTION</Text>
          <View style={styles.seatsGrid}>
            {booking.seatCodes.map((code, idx) => (
              <View key={idx} style={styles.seatPill}>
                <Text style={styles.seatPillText}>{code}</Text>
              </View>
            ))}
          </View>
          <View style={styles.divider} />
          <View style={styles.priceSummary}>
            <Text style={styles.summaryLabel}>Total Seats: {booking.numberOfSeats}</Text>
            <Text style={styles.summaryLabel}>Price per seat: ${booking.pricePerSeat}</Text>
          </View>
        </View>

        {/* Payment Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>PAYMENT SUMMARY</Text>
          <View style={styles.paymentRow}>
            <View style={styles.paymentMethod}>
              <Ionicons name={booking.paymentMethod === 'card' ? 'card-outline' : 'cash-outline'} size={20} color="white" />
              <Text style={styles.paymentMethodText}>{booking.paymentMethod.toUpperCase()}</Text>
            </View>
            <View style={[styles.pStatusBadge, { backgroundColor: booking.paymentStatus === 'paid' ? '#4CAF50' : '#e50914' }]}>
              <Text style={styles.pStatusText}>{booking.paymentStatus.toUpperCase()}</Text>
            </View>
          </View>
          {booking.paymentId && (
            <Text style={styles.txnId}>Transaction ID: {booking.paymentId}</Text>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Paid</Text>
            <Text style={styles.totalValue}>${booking.totalAmount}</Text>
          </View>
        </View>

        {/* Cancellation Reason (if any) */}
        {booking.cancellationReason && (
          <View style={[styles.card, { borderColor: '#e50914' }]}>
            <Text style={[styles.cardLabel, { color: '#e50914' }]}>CANCELLATION REASON</Text>
            <Text style={styles.reasonText}>{booking.cancellationReason}</Text>
            <Text style={styles.cancelDate}>Cancelled on: {new Date(booking.cancelledAt).toLocaleString()}</Text>
          </View>
        )}

        <View style={styles.actionButtons}>
          {(booking.bookingStatus === 'pending' || booking.bookingStatus === 'confirmed') && (
            <TouchableOpacity style={styles.cancelActionBtn} onPress={handleCancel}>
              <Text style={styles.cancelActionBtnText}>CANCEL BOOKING</Text>
            </TouchableOpacity>
          )}
          {booking.bookingStatus === 'confirmed' && (
            <TouchableOpacity 
              style={styles.downloadBtn} 
              onPress={() => Alert.alert("Download", "Feature coming soon")}
            >
              <Ionicons name="download-outline" size={20} color="white" />
              <Text style={styles.downloadBtnText}>DOWNLOAD TICKET</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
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
  statusBanner: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 10,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'CinzelBold',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cardLabel: {
    color: '#a0a0a0',
    fontSize: 10,
    fontFamily: 'CinzelBold',
    marginBottom: 10,
    letterSpacing: 1,
  },
  bookingNumber: {
    color: 'white',
    fontSize: 24,
    fontFamily: 'CinzelBold',
    textAlign: 'center',
    marginBottom: 20,
  },
  qrPlaceholder: {
    backgroundColor: 'white',
    width: 140,
    height: 140,
    alignSelf: 'center',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrText: {
    color: '#1a1a2e',
    fontSize: 8,
    fontFamily: 'CinzelBold',
    marginTop: 5,
  },
  movieRow: {
    flexDirection: 'row',
  },
  posterPlaceholder: {
    width: 80,
    height: 110,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  movieInfo: {
    flex: 1,
    marginLeft: 15,
  },
  movieTitle: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'CinzelBold',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  badgeText: {
    color: 'white',
    fontSize: 9,
    fontFamily: 'CinzelBold',
  },
  movieMeta: {
    color: '#a0a0a0',
    fontSize: 12,
    fontFamily: 'CinzelRegular',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  detailValue: {
    color: 'white',
    fontSize: 15,
    fontFamily: 'CinzelRegular',
    marginLeft: 15,
  },
  seatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  seatPill: {
    backgroundColor: 'rgba(229, 9, 20, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e50914',
  },
  seatPillText: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 15,
  },
  priceSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: '#a0a0a0',
    fontSize: 12,
    fontFamily: 'CinzelRegular',
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentMethodText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'CinzelBold',
    marginLeft: 10,
  },
  pStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  pStatusText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  txnId: {
    color: '#a0a0a0',
    fontSize: 11,
    fontFamily: 'CinzelRegular',
    marginBottom: 15,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  totalLabel: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'CinzelRegular',
  },
  totalValue: {
    color: '#e50914',
    fontSize: 24,
    fontFamily: 'CinzelBold',
  },
  reasonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'CinzelRegular',
    marginBottom: 8,
  },
  cancelDate: {
    color: '#a0a0a0',
    fontSize: 11,
    fontFamily: 'CinzelRegular',
    fontStyle: 'italic',
  },
  actionButtons: {
    marginTop: 10,
  },
  cancelActionBtn: {
    borderWidth: 1,
    borderColor: '#e50914',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  cancelActionBtnText: {
    color: '#e50914',
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  downloadBtn: {
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    height: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  downloadBtnText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'CinzelBold',
    marginLeft: 10,
  },
});

export default BookingDetailScreen;
