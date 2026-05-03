import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../../services/api';
import SeatGrid from '../../components/SeatGrid';

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  input: 'rgba(26, 26, 46, 0.8)',
  primary: '#e50914',
  text: '#ffffff',
  muted: '#a0a0a0',
  border: 'rgba(255,255,255,0.1)',
  available: '#4CAF50',
  selected: '#FFC107',
  booked: '#e50914',
  disabled: '#3a3a4e',
};

export default function SeatSelectionScreen({ navigation, route }) {
  const { showtimeId, hallName, showtime, pricePerSeat } = route.params || {};

  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  const [tooltipMessage, setTooltipMessage] = useState(null);

  const fetchSeats = async (showLoader = true) => {
    if (!showtimeId) return;
    try {
      if (showLoader) setLoading(true);
      const res = await API.get(`/seats/showtime/${showtimeId}`);
      const data = res.data?.success ? res.data.data : [];
      setSeats(Array.isArray(data) ? data : []);
      // Instead of resetting selectedSeats on polling, just update the available seats
      // Filter out any selected seats that are now booked
      if (showLoader) setSelectedSeats([]);
      else {
        setSelectedSeats((prev) => {
          const allSeats = flattenGroupedSeats(data);
          return prev.filter(sel => {
            const upToDateSeat = allSeats.find(s => String(s._id) === String(sel._id));
            return upToDateSeat && upToDateSeat.status !== 'booked';
          });
        });
      }
    } catch (err) {
      if (showLoader) Alert.alert('Error', err.response?.data?.message || 'Failed to load seats');
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  // Helper function to flatten grouped seats
  const flattenGroupedSeats = (grouped) => {
    const out = [];
    (Array.isArray(grouped) ? grouped : []).forEach((row) => {
      (Array.isArray(row?.seats) ? row.seats : []).forEach((seat) => out.push(seat));
    });
    return out;
  };

  useFocusEffect(
    useCallback(() => {
      fetchSeats(true);
      const interval = setInterval(() => {
        fetchSeats(false);
      }, 5000); // Poll every 5 seconds
      return () => clearInterval(interval);
    }, [showtimeId])
  );

  const selectedCodes = useMemo(
    () => selectedSeats.map((s) => s.seatCode).filter(Boolean),
    [selectedSeats]
  );

  const totalPrice = useMemo(() => {
    return selectedSeats.reduce((sum, s) => sum + (Number(s.price) || Number(pricePerSeat) || 0), 0);
  }, [selectedSeats, pricePerSeat]);

  const onSeatPress = (seat) => {
    if (!seat || seat.status === 'booked') return;

    setSelectedSeats((prev) => {
      const exists = prev.some((x) => String(x._id) === String(seat._id));
      if (exists) {
        setTooltipMessage(null); // Clear tooltip on deselect
        return prev.filter((x) => String(x._id) !== String(seat._id));
      }
      
      if (prev.length >= 8) {
        Alert.alert('Maximum Limit', 'You can select up to 8 seats per booking.');
        return prev;
      }
      
      // Show tooltip message temporarily
      setTooltipMessage(`${seat.seatCode || seat.seatNumber} selected - $${seat.price || pricePerSeat || 0}`);
      setTimeout(() => setTooltipMessage(null), 3000); // Hide after 3 seconds

      return [...prev, seat];
    });
  };

  const confirmBooking = () => {
    if (selectedSeats.length === 0 || !showtimeId) return;
    
    navigation.navigate('BookingConfirm', {
      movieTitle: route.params.movieTitle,
      hallName: route.params.hallName,
      showtime: route.params.showtime,
      showDate: route.params.showDate,
      selectedSeats: selectedSeats,
      pricePerSeat: route.params.pricePerSeat,
      totalAmount: selectedSeats.length * route.params.pricePerSeat,
      showtimeId: route.params.showtimeId,
      hallId: route.params.hallId,
      movieId: route.params.movieId,
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading Seats...</Text>
      </View>
    );
  }

  const hasSeats = Array.isArray(seats) && seats.length > 0;
  const hasSelection = selectedSeats.length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Seats</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoHall} numberOfLines={1}>
            {hallName || 'Hall'}
          </Text>
          <Text style={styles.infoTime} numberOfLines={1}>
            {showtime || ''}
          </Text>
        </View>
        <View style={styles.infoDivider} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 220 }}
        showsVerticalScrollIndicator={false}
      >
        {!hasSeats ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="grid-outline" size={56} color={COLORS.disabled} />
            <Text style={styles.emptyTitle}>No seats generated yet</Text>
            <Text style={styles.emptySub}>Please try again later or contact the admin.</Text>
          </View>
        ) : (
          <>
            <SeatGrid seats={seats} onSeatPress={onSeatPress} selectedSeats={selectedSeats} />

            <View style={styles.legend}>
              <LegendItem color={COLORS.available} label="Available" />
              <LegendItem color={COLORS.selected} label="Selected" />
              <LegendItem color={COLORS.booked} label="Booked" />
            </View>
          </>
        )}
        {tooltipMessage && (
          <View style={styles.tooltipContainer}>
            <Text style={styles.tooltipText}>{tooltipMessage}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomWrap}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Selected Seats</Text>
          <Text style={styles.summaryValue} numberOfLines={1}>
            {hasSelection ? selectedCodes.join(', ') : 'None'}
          </Text>
        </View>
        <View style={[styles.summaryRow, { marginTop: 8 }]}>
          <Text style={styles.summaryLabel}>Total Price</Text>
          <Text style={styles.summaryValue}>${hasSelection ? totalPrice : 0}</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          disabled={!hasSelection || confirming || !hasSeats}
          onPress={confirmBooking}
          style={[
            styles.confirmBtn,
            {
              backgroundColor: hasSelection ? COLORS.primary : COLORS.disabled,
              opacity: confirming ? 0.8 : 1,
            },
          ]}
        >
          <Text style={styles.confirmBtnText}>
            {hasSelection ? 'CONFIRM BOOKING' : 'SELECT SEATS'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function LegendItem({ color, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 16,
    fontFamily: 'CinzelRegular',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.card,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
  infoCard: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  infoHall: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
    flex: 1,
  },
  infoTime: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 12,
    letterSpacing: 1,
  },
  infoDivider: {
    height: 2,
    backgroundColor: COLORS.primary,
    width: '100%',
    borderRadius: 2,
    marginTop: 12,
  },
  legend: {
    marginTop: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 12,
  },
  bottomWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  summaryLabel: {
    color: COLORS.muted,
    fontFamily: 'CinzelBold',
    fontSize: 12,
    letterSpacing: 1,
  },
  summaryValue: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 12,
    letterSpacing: 1,
    flex: 1,
    textAlign: 'right',
  },
  confirmBtn: {
    marginTop: 14,
    width: '100%',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
    letterSpacing: 3,
  },
  emptyContainer: {
    marginTop: 60,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    marginTop: 14,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 16,
    textAlign: 'center',
  },
  emptySub: {
    marginTop: 8,
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  tooltipContainer: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: 'rgba(229, 9, 20, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    zIndex: 100,
  },
  tooltipText: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 12,
  },
});

