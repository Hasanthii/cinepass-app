import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  primary: '#e50914',
  text: '#ffffff',
  muted: '#a0a0a0',
  success: '#4CAF50',
  border: 'rgba(255,255,255,0.1)',
};

export default function BookingSuccessScreen({ navigation, route }) {
  const {
    bookingNumber,
    movieTitle,
    seats,
    totalAmount,
    showtime,
    hallName,
    paymentMethod,
  } = route.params;

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.topSection}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Ionicons name="checkmark-circle" size={100} color={COLORS.success} />
        </Animated.View>
        <Animated.Text style={[styles.successTitle, { opacity: fadeAnim }]}>
          Booking Confirmed!
        </Animated.Text>
        <Animated.Text style={[styles.successSubtitle, { opacity: fadeAnim }]}>
          Your seats are reserved
        </Animated.Text>
      </View>

      <Animated.View style={[styles.ticketContainer, { opacity: fadeAnim }]}>
        <View style={styles.ticket}>
          <Text style={styles.ticketMovieTitle}>{movieTitle}</Text>
          <View style={styles.ticketDivider} />
          
          <View style={styles.ticketRow}>
            <TicketDetail label="Hall" value={hallName} />
            <TicketDetail label="Time" value={showtime} />
          </View>

          <View style={styles.ticketRow}>
            <TicketDetail label="Seats" value={seats} />
            <TicketDetail label="Total" value={`$${totalAmount}`} />
          </View>

          <View style={styles.ticketDashedLine} />

          <View style={styles.ticketFooter}>
            <View>
              <Text style={styles.bookingNumberLabel}>BOOKING NUMBER</Text>
              <Text style={styles.bookingNumber}>#{bookingNumber}</Text>
            </View>
            <View style={styles.qrPlaceholder}>
              <QRCode
                value={bookingNumber || 'CINEPASS'}
                size={48}
                color={COLORS.background}
                backgroundColor={COLORS.text}
              />
            </View>
          </View>
          
          <View style={styles.paymentBadge}>
            <Text style={styles.paymentBadgeText}>{paymentMethod.toUpperCase()}</Text>
          </View>
        </View>
      </Animated.View>

      <View style={styles.bottomSection}>
        <TouchableOpacity 
          style={styles.viewBookingsBtn}
          onPress={() => navigation.navigate('MyBookings')}
        >
          <Text style={styles.viewBookingsBtnText}>VIEW MY BOOKINGS</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.backToMoviesBtn}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
        >
          <Text style={styles.backToMoviesBtnText}>BACK TO MOVIES</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function TicketDetail({ label, value }) {
  return (
    <View style={styles.ticketDetail}>
      <Text style={styles.ticketDetailLabel}>{label}</Text>
      <Text style={styles.ticketDetailValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
  },
  topSection: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 30,
  },
  successTitle: {
    color: COLORS.text,
    fontSize: 26,
    fontFamily: 'CinzelBold',
    marginTop: 16,
  },
  successSubtitle: {
    color: COLORS.muted,
    fontSize: 16,
    fontFamily: 'CinzelRegular',
    marginTop: 8,
  },
  ticketContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ticket: {
    backgroundColor: COLORS.card,
    width: '100%',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
    overflow: 'hidden',
  },
  ticketMovieTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontFamily: 'CinzelBold',
    textAlign: 'center',
    marginBottom: 16,
  },
  ticketDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 20,
  },
  ticketRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 20,
  },
  ticketDetail: {
    flex: 1,
  },
  ticketDetailLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  ticketDetailValue: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  ticketDashedLine: {
    height: 1,
    borderWidth: 1,
    borderColor: COLORS.muted,
    borderStyle: 'dashed',
    marginVertical: 20,
    opacity: 0.3,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingNumberLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  bookingNumber: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  qrPlaceholder: {
    width: 60,
    height: 60,
    backgroundColor: COLORS.text,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrText: {
    color: COLORS.background,
    fontFamily: 'CinzelBold',
    fontSize: 12,
  },
  paymentBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(229, 9, 20, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  paymentBadgeText: {
    color: COLORS.primary,
    fontSize: 9,
    fontFamily: 'CinzelBold',
  },
  bottomSection: {
    paddingBottom: 40,
    gap: 16,
  },
  viewBookingsBtn: {
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  viewBookingsBtnText: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
  backToMoviesBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  backToMoviesBtnText: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
});
