import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  StatusBar,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const BookingSuccessScreen = ({ route, navigation }) => {
  const {
    bookingNumber,
    movieTitle,
    seats,
    totalAmount,
    showtime,
    hallName,
    paymentMethod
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
      })
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.content}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Ionicons name="checkmark-circle" size={100} color="#4CAF50" />
        </Animated.View>
        
        <Text style={styles.successTitle}>Booking Confirmed!</Text>
        <Text style={styles.successSubtitle}>Your seats are reserved</Text>

        <Animated.View style={[styles.ticketContainer, { opacity: fadeAnim }]}>
          <View style={styles.ticketHeader}>
            <Text style={styles.ticketMovieTitle}>{movieTitle}</Text>
          </View>
          
          <View style={styles.dashedLine} />

          <View style={styles.ticketBody}>
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Hall</Text>
                <Text style={styles.detailValue}>{hallName}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Time</Text>
                <Text style={styles.detailValue}>{showtime}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Seats</Text>
                <Text style={styles.detailValue}>{seats}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Total</Text>
                <Text style={styles.detailValue}>${totalAmount}</Text>
              </View>
            </View>

            <View style={styles.footerRow}>
              <View>
                <Text style={styles.refLabel}>Booking Reference</Text>
                <Text style={styles.refValue}>#{bookingNumber}</Text>
              </View>
              <View style={styles.methodBadge}>
                <Text style={styles.methodText}>{paymentMethod.toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.qrPlaceholder}>
              <Ionicons name="qr-code-outline" size={60} color="#1a1a2e" />
              <Text style={styles.qrText}>SCAN TICKET</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      <View style={styles.footerButtons}>
        <TouchableOpacity 
          style={styles.outlineBtn}
          onPress={() => navigation.navigate('MyBookings')}
        >
          <Text style={styles.outlineBtnText}>VIEW MY BOOKINGS</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.primaryBtn}
          onPress={() => navigation.navigate('Bookings')}
        >
          <Text style={styles.primaryBtnText}>BACK TO MOVIES</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
    padding: 20,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
  },
  successTitle: {
    color: 'white',
    fontSize: 28,
    fontFamily: 'CinzelBold',
    marginTop: 20,
  },
  successSubtitle: {
    color: '#a0a0a0',
    fontSize: 16,
    fontFamily: 'CinzelRegular',
    marginTop: 5,
    marginBottom: 30,
  },
  ticketContainer: {
    width: '100%',
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  ticketHeader: {
    padding: 20,
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
  },
  ticketMovieTitle: {
    color: 'white',
    fontSize: 20,
    fontFamily: 'CinzelBold',
    textAlign: 'center',
  },
  dashedLine: {
    height: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderStyle: 'dashed',
    marginHorizontal: 10,
  },
  ticketBody: {
    padding: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    color: '#a0a0a0',
    fontSize: 12,
    fontFamily: 'CinzelRegular',
    marginBottom: 4,
  },
  detailValue: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 25,
  },
  refLabel: {
    color: '#a0a0a0',
    fontSize: 10,
    fontFamily: 'CinzelRegular',
  },
  refValue: {
    color: '#a0a0a0',
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  methodBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  methodText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  qrPlaceholder: {
    backgroundColor: 'white',
    width: 120,
    height: 120,
    alignSelf: 'center',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  qrText: {
    color: '#1a1a2e',
    fontSize: 10,
    fontFamily: 'CinzelBold',
    marginTop: 5,
  },
  footerButtons: {
    paddingBottom: 30,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  outlineBtnText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  primaryBtn: {
    backgroundColor: '#e50914',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'CinzelBold',
  },
});

export default BookingSuccessScreen;
