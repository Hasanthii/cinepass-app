import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import API from '../../services/api';

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  input: 'rgba(26, 26, 46, 0.8)',
  primary: '#e50914',
  text: '#ffffff',
  muted: '#a0a0a0',
  border: 'rgba(255,255,255,0.1)',
  success: '#4caf50',
};

export default function CheckoutScreen({ navigation, route }) {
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
    movieId,
    discount = 0,
    appliedPromo = null,
  } = route.params;

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cvv, setCvv] = useState('');
  const [billUploaded, setBillUploaded] = useState(false);
  const [loading, setLoading] = useState(false);

  const finalAmount = totalAmount - discount;

  const handleProceedToPayment = async () => {
    try {
      setLoading(true);

      // Validation
      if (paymentMethod === 'card') {
        if (!cardHolderName.trim() || cardNumber.length < 4 || !cvv) {
          Alert.alert('Error', 'Please fill in all card details correctly.');
          setLoading(false);
          return;
        }
      } else if (paymentMethod === 'online' && !billUploaded) {
        Alert.alert('Error', 'Please upload your payment bill receipt first.');
        setLoading(false);
        return;
      }

      // 1. Create Booking
      const bookingRes = await API.post('/bookings', {
        movieId,
        showtimeId,
        hallId,
        seatIds: selectedSeats.map((s) => s._id),
        pricePerSeat,
        discountAmount: discount,
        appliedPromo: appliedPromo,
      });

      if (!bookingRes.data.success) {
        throw new Error(bookingRes.data.message || 'Booking creation failed');
      }

      const booking = bookingRes.data.data;

      // 2. Process Payment
      const paymentData = {
        bookingId: booking._id,
        paymentMethod,
        amount: finalAmount,
      };

      if (paymentMethod === 'card') {
        paymentData.cardLastFour = cardNumber.slice(-4);
        paymentData.cardBrand = 'Visa'; // Defaulting for now
      }

      const paymentRes = await API.post('/payments/process', paymentData);

      if (paymentRes.data.success) {
        navigation.replace('BookingSuccess', {
          bookingNumber: booking.bookingNumber,
          movieTitle,
          seats: selectedSeats.map((s) => s.seatCode).join(', '),
          totalAmount: finalAmount,
          showtime,
          hallName,
          paymentMethod,
        });
      } else {
        Alert.alert('Payment Failed', paymentRes.data.message || 'Try again.');
      }
    } catch (error) {
      console.error('Booking/Payment Error:', error);
      const msg = error.response?.data?.message || error.message || 'Something went wrong';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadBill = () => {
    // Simulate an upload delay
    setTimeout(() => {
      setBillUploaded(true);
      Alert.alert('Success', 'Bill uploaded successfully!');
    }, 1000);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Bill Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <Text style={styles.movieTitle}>{movieTitle}</Text>
          
          <View style={styles.divider} />
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Seats ({selectedSeats.length})</Text>
            <Text style={styles.detailValue}>{selectedSeats.map((s) => s.seatCode).join(', ')}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Subtotal</Text>
            <Text style={styles.detailValue}>${totalAmount}</Text>
          </View>

          {discount > 0 && (
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: COLORS.success }]}>Discount applied</Text>
              <Text style={[styles.detailValue, { color: COLORS.success }]}>-${discount}</Text>
            </View>
          )}

          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalValue}>${finalAmount}</Text>
          </View>
        </View>

        {/* Payment Methods */}
        <Text style={[styles.sectionTitle, { marginLeft: 20, marginBottom: 12 }]}>Payment Method</Text>
        <View style={styles.paymentSelector}>
          <PaymentOption 
            id="card"
            label="Card"
            icon="card-outline"
            selected={paymentMethod === 'card'}
            onSelect={() => setPaymentMethod('card')}
          />
          <PaymentOption 
            id="cash"
            label="Cash"
            icon="cash-outline"
            selected={paymentMethod === 'cash'}
            onSelect={() => setPaymentMethod('cash')}
          />
          <PaymentOption 
            id="online"
            label="Online"
            icon="cloud-upload-outline"
            selected={paymentMethod === 'online'}
            onSelect={() => setPaymentMethod('online')}
          />
        </View>

        {/* Dynamic Forms based on Payment Method */}
        {paymentMethod === 'card' && (
          <View style={styles.card}>
            <Text style={styles.inputLabel}>Card Holder Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. John Doe"
              placeholderTextColor={COLORS.muted}
              value={cardHolderName}
              onChangeText={setCardHolderName}
            />

            <Text style={styles.inputLabel}>Card Number</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 4242 4242 4242 4242"
              placeholderTextColor={COLORS.muted}
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="numeric"
            />

            <Text style={styles.inputLabel}>CVV Number</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 123"
              placeholderTextColor={COLORS.muted}
              value={cvv}
              onChangeText={setCvv}
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
            />
          </View>
        )}

        {paymentMethod === 'cash' && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 30 }]}>
            <Ionicons name="cash-outline" size={48} color={COLORS.success} />
            <Text style={[styles.movieTitle, { marginTop: 12, textAlign: 'center' }]}>Pay at Counter</Text>
            <Text style={[styles.detailLabel, { textAlign: 'center', marginTop: 8 }]}>
              Please pay the exact amount at the ticket counter to confirm your seats.
            </Text>
          </View>
        )}

        {paymentMethod === 'online' && (
          <View style={styles.card}>
            <Text style={styles.inputLabel}>Upload Payment Bill (Receipt)</Text>
            <Text style={[styles.detailLabel, { marginBottom: 16 }]}>
              Please transfer the total amount and upload the screenshot of the transaction.
            </Text>
            
            {billUploaded ? (
              <View style={styles.uploadSuccessBox}>
                <Ionicons name="checkmark-circle" size={32} color={COLORS.success} />
                <Text style={styles.uploadSuccessText}>Bill Uploaded Successfully</Text>
                <TouchableOpacity onPress={() => setBillUploaded(false)}>
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadBtn} onPress={handleUploadBill}>
                <Ionicons name="cloud-upload" size={24} color={COLORS.text} />
                <Text style={styles.uploadBtnText}>Choose File to Upload</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.proceedBtn} 
          onPress={handleProceedToPayment}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.text} />
          ) : (
            <Text style={styles.proceedBtnText}>PROCEED TO PAYMENT</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function PaymentOption({ label, icon, selected, onSelect }) {
  return (
    <TouchableOpacity 
      style={[styles.paymentOption, selected && styles.paymentOptionSelected]}
      onPress={onSelect}
    >
      <Ionicons name={icon} size={24} color={selected ? COLORS.primary : COLORS.muted} />
      <Text style={[styles.paymentLabel, selected && styles.paymentLabelSelected]}>{label}</Text>
    </TouchableOpacity>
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
    letterSpacing: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontFamily: 'CinzelBold',
    marginBottom: 12,
  },
  movieTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontFamily: 'CinzelBold',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 14,
    fontFamily: 'CinzelRegular',
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
    maxWidth: '70%',
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  totalLabel: {
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'CinzelBold',
  },
  totalValue: {
    color: COLORS.primary,
    fontSize: 24,
    fontFamily: 'CinzelBold',
  },
  paymentSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  paymentOption: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  paymentOptionSelected: {
    borderColor: COLORS.primary,
  },
  paymentLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  paymentLabelSelected: {
    color: COLORS.text,
  },
  inputLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelBold',
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.input,
    borderRadius: 12,
    padding: 12,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  uploadBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  uploadBtnText: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
  },
  uploadSuccessBox: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadSuccessText: {
    color: COLORS.success,
    fontFamily: 'CinzelBold',
    fontSize: 14,
  },
  removeText: {
    color: COLORS.primary,
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    marginTop: 8,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  proceedBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  proceedBtnText: {
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
});
