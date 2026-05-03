import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');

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

export default function BookingDetailScreen({ navigation, route }) {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchBookingDetail = async () => {
    try {
      const res = await API.get(`/bookings/${bookingId}`);
      if (res.data.success) {
        setBooking(res.data.data);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load booking details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBookingDetail();
    }, [bookingId])
  );

  const handleCancelBooking = () => {
    Alert.prompt(
      'Cancel Booking',
      'Are you sure you want to cancel? Enter reason:',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          onPress: async (reason) => {
            if (!reason) {
              Alert.alert('Error', 'Reason is required');
              return;
            }
            try {
              const res = await API.put(`/bookings/${bookingId}/cancel`, { cancellationReason: reason });
              if (res.data.success) {
                Alert.alert('Success', 'Booking cancelled');
                fetchBookingDetail();
              }
            } catch (error) {
              Alert.alert('Error', error.response?.data?.message || 'Failed to cancel');
            }
          },
          style: 'destructive',
        },
      ],
      'plain-text'
    );
  };

  const handleShare = () => {
    Alert.alert('Share', 'Share feature coming soon');
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!booking) return null;

  const statusColor = COLORS[booking.bookingStatus.toLowerCase()] || COLORS.muted;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Details</Text>
        <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
          <Ionicons name="share-social-outline" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={[styles.statusBanner, { backgroundColor: statusColor }]}>
        <Text style={styles.statusText}>{booking.bookingStatus.toUpperCase()}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Booking Reference Card */}
        <View style={styles.card}>
          <Text style={styles.label}>BOOKING REFERENCE</Text>
          <Text style={styles.bookingNumber}>#{booking.bookingNumber}</Text>
          <View style={styles.qrContainer}>
            <View style={styles.qrBox}>
              <View style={{ backgroundColor: '#fff', padding: 10, borderRadius: 8, marginBottom: 8 }}>
                <QRCode
                  value={booking.bookingNumber || 'CINEPASS'}
                  size={120}
                />
              </View>
              <Text style={styles.qrText}>SCAN AT THEATER</Text>
            </View>
          </View>
        </View>

        {/* Movie Details Card */}
        <View style={styles.card}>
          <View style={styles.movieHeader}>
            <View style={styles.posterPlaceholder}>
                <Ionicons name="film" size={40} color={COLORS.muted} />
            </View>
            <View style={styles.movieMeta}>
              <Text style={styles.movieTitle}>{booking.movie?.title}</Text>
              <View style={styles.badgeRow}>
                <Badge text={booking.movie?.genre} />
                <Badge text={booking.movie?.language} />
                <Badge text={booking.movie?.rating} />
              </View>
              <Text style={styles.durationText}>{booking.movie?.duration} mins</Text>
            </View>
          </View>
        </View>

        {/* Show Details Card */}
        <View style={styles.card}>
          <DetailItem icon="calendar" label="Date" value={new Date(booking.showtime?.date).toDateString()} />
          <DetailItem icon="time" label="Showtime" value={`${booking.showtime?.startTime} - ${booking.showtime?.endTime}`} />
          <DetailItem icon="videocam" label="Hall" value={booking.hall?.name} />
          <DetailItem icon="tv" label="Experience" value="Standard 2D" />
        </View>

        {/* Seat Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Seat Information</Text>
          <View style={styles.seatPillContainer}>
            {booking.seatCodes.map((code, idx) => (
              <View key={idx} style={styles.seatPill}>
                <Text style={styles.seatPillText}>{code}</Text>
              </View>
            ))}
          </View>
          <SummaryRow label="Number of Seats" value={booking.numberOfSeats} />
          <SummaryRow label="Price per Seat" value={`$${booking.pricePerSeat}`} />
        </View>

        {/* Payment Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Details</Text>
          <SummaryRow 
            label="Payment Method" 
            value={booking.paymentMethod.toUpperCase()} 
            icon={booking.paymentMethod === 'card' ? 'card' : 'cash'} 
          />
          <SummaryRow 
            label="Payment Status" 
            value={booking.paymentStatus.toUpperCase()} 
            color={booking.paymentStatus === 'paid' ? COLORS.confirmed : COLORS.pending}
          />
          {booking.paymentId && (
            <SummaryRow label="Transaction ID" value={booking.paymentId} monospace />
          )}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Paid</Text>
            <Text style={styles.totalValue}>${booking.totalAmount}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        {(booking.bookingStatus === 'pending' || booking.bookingStatus === 'confirmed') && (
          <TouchableOpacity 
            style={styles.cancelActionBtn}
            onPress={handleCancelBooking}
          >
            <Text style={styles.cancelActionText}>CANCEL BOOKING</Text>
          </TouchableOpacity>
        )}

        {booking.bookingStatus === 'confirmed' && (
          <TouchableOpacity 
            style={styles.downloadBtn}
            onPress={() => Alert.alert('Download', 'Feature coming soon')}
          >
            <Ionicons name="download-outline" size={20} color={COLORS.text} />
            <Text style={styles.downloadBtnText}>DOWNLOAD TICKET</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Badge({ text }) {
  if (!text) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{text}</Text>
    </View>
  );
}

function DetailItem({ icon, label, value }) {
  return (
    <View style={styles.detailItem}>
      <View style={styles.iconCircle}>
        <Ionicons name={`${icon}-outline`} size={18} color={COLORS.primary} />
      </View>
      <View style={styles.detailTextContainer}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

function SummaryRow({ label, value, color, icon, monospace }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <View style={styles.summaryValueContainer}>
        {icon && <Ionicons name={`${icon}-outline`} size={14} color={COLORS.muted} style={{ marginRight: 6 }} />}
        <Text style={[
          styles.summaryValue, 
          color && { color },
          monospace && { fontFamily: 'Courier' }
        ]}>
          {value}
        </Text>
      </View>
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
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontFamily: 'CinzelBold',
  },
  shareBtn: {
    padding: 4,
  },
  statusBanner: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
  },
  statusText: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  bookingNumber: {
    color: COLORS.text,
    fontSize: 24,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  qrContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  qrBox: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    width: 160,
  },
  qrText: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  movieHeader: {
    flexDirection: 'row',
    gap: 16,
  },
  posterPlaceholder: {
    width: 80,
    height: 120,
    backgroundColor: COLORS.input,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  movieMeta: {
    flex: 1,
    justifyContent: 'center',
  },
  movieTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontFamily: 'CinzelBold',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: COLORS.muted,
    fontSize: 9,
    fontFamily: 'CinzelBold',
  },
  durationText: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  cardTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontFamily: 'CinzelBold',
    marginBottom: 16,
  },
  seatPillContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  seatPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  seatPillText: {
    color: COLORS.text,
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 13,
    fontFamily: 'CinzelRegular',
  },
  summaryValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 13,
    fontFamily: 'CinzelBold',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'CinzelBold',
  },
  totalValue: {
    color: COLORS.primary,
    fontSize: 22,
    fontFamily: 'CinzelBold',
  },
  cancelActionBtn: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelActionText: {
    color: COLORS.primary,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
  downloadBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  downloadBtnText: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
});
