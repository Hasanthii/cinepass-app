import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../services/api';

const BookingConfirmScreen = ({ route, navigation }) => {
  const {
    movieTitle,
    hallName,
    showtime,
    showDate,
    selectedSeats,
    pricePerSeat,
    totalAmount,
    showtimeId,
    hallId,
    movieId
  } = route.params;

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardBrand, setCardBrand] = useState('Visa');
  const [loading, setLoading] = useState(false);

  const handleProceed = async () => {
    setLoading(true);
    try {
      // 1. Create Booking
      const bookingRes = await API.post('/bookings', {
        movieId,
        showtimeId,
        hallId,
        seatIds: selectedSeats.map(s => s._id),
        pricePerSeat,
        paymentMethod
      });

      if (bookingRes.data.success) {
        const booking = bookingRes.data.data;

        // 2. Process Payment
        const paymentRes = await API.post('/payments/process', {
          bookingId: booking._id,
          paymentMethod,
          amount: totalAmount,
          cardLastFour: paymentMethod === 'card' ? cardNumber.slice(-4) : null,
          cardBrand: paymentMethod === 'card' ? cardBrand : null
        });

        if (paymentRes.data.success) {
          navigation.navigate('BookingSuccess', {
            bookingNumber: booking.bookingNumber,
            movieTitle,
            seats: booking.seatCodes.join(', '),
            totalAmount,
            showtime,
            hallName,
            paymentMethod
          });
        } else {
          Alert.alert('Payment Failed', 'Something went wrong with your payment. Please try again.');
        }
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to complete booking');
    } finally {
      setLoading(false);
    }
  };

  const PaymentOption = ({ id, label, icon }) => (
    <TouchableOpacity
      style={[
        styles.paymentCard,
        paymentMethod === id && styles.paymentCardSelected
      ]}
      onPress={() => setPaymentMethod(id)}
    >
      <Ionicons
        name={icon}
        size={24}
        color={paymentMethod === id ? '#e50914' : '#a0a0a0'}
      />
      <Text style={[
        styles.paymentLabel,
        paymentMethod === id && styles.paymentLabelSelected
      ]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Booking</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Movie Info Card */}
        <View style={styles.card}>
          <Text style={styles.movieTitle}>{movieTitle}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={16} color="#a0a0a0" />
            <Text style={styles.infoText}>{hallName} • {showtime}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={16} color="#a0a0a0" />
            <Text style={styles.infoText}>{new Date(showDate).toDateString()}</Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={styles.badge}><Text style={styles.badgeText}>ENG</Text></View>
            <View style={styles.badge}><Text style={styles.badgeText}>UA</Text></View>
          </View>
        </View>

        {/* Seat Summary Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Selected Seats</Text>
          <View style={styles.seatsContainer}>
            {selectedSeats.map((seat, index) => (
              <View key={index} style={styles.seatPill}>
                <Text style={styles.seatPillText}>{seat.code}</Text>
              </View>
            ))}
          </View>
          <View style={styles.divider} />
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Seats ({selectedSeats.length})</Text>
            <Text style={styles.priceValue}>${pricePerSeat} x {selectedSeats.length}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>${totalAmount}</Text>
          </View>
        </View>

        {/* Payment Method Selector */}
        <Text style={styles.sectionHeading}>Payment Method</Text>
        <View style={styles.paymentContainer}>
          <PaymentOption id="card" label="Card" icon="card-outline" />
          <PaymentOption id="cash" label="Cash" icon="cash-outline" />
          <PaymentOption id="online" label="Online" icon="phone-portrait-outline" />
        </View>

        {/* Card Details (Conditional) */}
        {paymentMethod === 'card' && (
          <View style={styles.cardDetails}>
            <TextInput
              style={styles.input}
              placeholder="Card Number (Last 4 digits)"
              placeholderTextColor="#a0a0a0"
              keyboardType="numeric"
              maxLength={4}
              value={cardNumber}
              onChangeText={setCardNumber}
            />
            <View style={styles.brandRow}>
              {['Visa', 'Mastercard', 'Amex'].map(brand => (
                <TouchableOpacity
                  key={brand}
                  style={[styles.brandBtn, cardBrand === brand && styles.brandBtnSelected]}
                  onPress={() => setCardBrand(brand)}
                >
                  <Text style={[styles.brandBtnText, cardBrand === brand && styles.brandBtnTextSelected]}>{brand}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <Text style={styles.termsText}>
          By proceeding, you agree to our Terms of Service and Cancellation Policy.
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.proceedBtn}
          onPress={handleProceed}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.proceedBtnText}>PROCEED TO PAYMENT</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontFamily: 'CinzelBold',
  },
  scrollContent: {
    padding: 20,
  },
  card: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  movieTitle: {
    color: 'white',
    fontSize: 22,
    fontFamily: 'CinzelBold',
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  infoText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    marginLeft: 8,
    fontSize: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  sectionTitle: {
    color: '#e50914',
    fontFamily: 'CinzelBold',
    fontSize: 16,
    marginBottom: 15,
  },
  seatsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
  },
  seatPill: {
    backgroundColor: 'rgba(229, 9, 20, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e50914',
  },
  seatPillText: {
    color: 'white',
    fontFamily: 'CinzelBold',
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 15,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  priceLabel: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
  },
  priceValue: {
    color: 'white',
    fontFamily: 'CinzelRegular',
  },
  totalLabel: {
    color: 'white',
    fontFamily: 'CinzelBold',
    fontSize: 16,
  },
  totalValue: {
    color: '#e50914',
    fontFamily: 'CinzelBold',
    fontSize: 22,
  },
  sectionHeading: {
    color: 'white',
    fontFamily: 'CinzelBold',
    fontSize: 18,
    marginBottom: 15,
  },
  paymentContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  paymentCard: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  paymentCardSelected: {
    borderColor: '#e50914',
  },
  paymentLabel: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    marginTop: 8,
    fontSize: 12,
  },
  paymentLabelSelected: {
    color: 'white',
    fontFamily: 'CinzelBold',
  },
  cardDetails: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: 'rgba(26, 26, 46, 0.8)',
    borderRadius: 12,
    padding: 15,
    color: 'white',
    fontFamily: 'CinzelRegular',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 15,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  brandBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginHorizontal: 5,
  },
  brandBtnSelected: {
    backgroundColor: '#e50914',
  },
  brandBtnText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
  },
  brandBtnTextSelected: {
    color: 'white',
    fontFamily: 'CinzelBold',
  },
  termsText: {
    color: '#a0a0a0',
    fontSize: 11,
    textAlign: 'center',
    fontFamily: 'CinzelRegular',
    marginVertical: 10,
  },
  footer: {
    padding: 20,
    backgroundColor: '#0a0a1a',
  },
  proceedBtn: {
    backgroundColor: '#e50914',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  proceedBtnText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'CinzelBold',
  },
});

export default BookingConfirmScreen;
