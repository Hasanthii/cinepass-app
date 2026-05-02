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
};

export default function BookingConfirmScreen({ navigation, route }) {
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
  } = route.params;

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardBrand, setCardBrand] = useState('Visa');
  const [loading, setLoading] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [verifyingPromo, setVerifyingPromo] = useState(false);

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    
    try {
      setVerifyingPromo(true);
      const res = await API.post('/promotions/validate', {
        promoCode: promoCode.trim(),
        totalAmount,
        ticketCount: selectedSeats.length
      });
      
      if (res.data.success) {
        setDiscount(res.data.data.discountAmount);
        setAppliedPromo(promoCode.trim().toUpperCase());
        Alert.alert('Success', `Promo code applied! You saved $${res.data.data.discountAmount}`);
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Invalid promo code';
      Alert.alert('Error', msg);
      setDiscount(0);
      setAppliedPromo(null);
    } finally {
      setVerifyingPromo(false);
    }
  };

  const handleProceedToPayment = async () => {
    console.log('--- Proceeding to Payment ---');
    console.log('Using API URL:', API.defaults.baseURL);
    try {
      setLoading(true);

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
        amount: totalAmount - discount,
      };

      if (paymentMethod === 'card') {
        if (cardNumber.length < 4) {
          Alert.alert('Error', 'Please enter at least the last 4 digits of your card.');
          setLoading(false);
          return;
        }
        paymentData.cardLastFour = cardNumber.slice(-4);
        paymentData.cardBrand = cardBrand;
      }

      const paymentRes = await API.post('/payments/process', paymentData);

      if (paymentRes.data.success) {
        navigation.replace('BookingSuccess', {
          bookingNumber: booking.bookingNumber,
          movieTitle,
          seats: selectedSeats.map((s) => s.seatCode).join(', '),
          totalAmount: totalAmount - discount,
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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Booking</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Movie Info Card */}
        <View style={styles.card}>
          <Text style={styles.movieTitle}>{movieTitle}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="videocam-outline" size={16} color={COLORS.muted} />
            <Text style={styles.infoText}>{hallName} • {showtime}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={16} color={COLORS.muted} />
            <Text style={styles.infoText}>{showDate}</Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={styles.badge}><Text style={styles.badgeText}>2D</Text></View>
            <View style={styles.badge}><Text style={styles.badgeText}>UA</Text></View>
            <View style={styles.badge}><Text style={styles.badgeText}>English</Text></View>
          </View>
        </View>

        {/* Seat Summary Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Selected Seats</Text>
          <View style={styles.seatPillContainer}>
            {selectedSeats.map((seat) => (
              <View key={seat._id} style={styles.seatPill}>
                <Text style={styles.seatPillText}>{seat.seatCode}</Text>
              </View>
            ))}
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Number of Seats</Text>
            <Text style={styles.detailValue}>{selectedSeats.length}</Text>
          </View>
           <View style={styles.detailRow}>
             <Text style={styles.detailLabel}>Price per Seat</Text>
             <Text style={styles.detailValue}>${pricePerSeat}</Text>
           </View>
           {discount > 0 && (
             <View style={styles.detailRow}>
               <Text style={[styles.detailLabel, { color: '#4caf50' }]}>Promo Discount</Text>
               <Text style={[styles.detailValue, { color: '#4caf50' }]}>-${discount}</Text>
             </View>
           )}
           <View style={styles.divider} />
           <View style={styles.detailRow}>
             <Text style={styles.totalLabel}>Total Amount</Text>
             <Text style={styles.totalValue}>${totalAmount - discount}</Text>
           </View>
         </View>
 
         {/* Promo Code Card */}
         <View style={styles.card}>
           <Text style={styles.sectionTitle}>Promo Code</Text>
           <View style={styles.promoInputContainer}>
             <TextInput
               style={[styles.input, { flex: 1, marginBottom: 0, marginRight: 10 }]}
               placeholder="Enter Promo Code"
               placeholderTextColor={COLORS.muted}
               value={promoCode}
               onChangeText={setPromoCode}
               autoCapitalize="characters"
             />
             <TouchableOpacity 
               style={[styles.applyBtn, (!promoCode || verifyingPromo) && styles.applyBtnDisabled]}
               onPress={handleApplyPromo}
               disabled={!promoCode || verifyingPromo}
             >
               {verifyingPromo ? (
                 <ActivityIndicator size="small" color="#fff" />
               ) : (
                 <Text style={styles.applyBtnText}>APPLY</Text>
               )}
             </TouchableOpacity>
           </View>
           {appliedPromo && (
             <Text style={styles.appliedText}>Applied: {appliedPromo}</Text>
           )}
         </View>

        {/* Payment Method Selector */}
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
            icon="phone-portrait-outline"
            selected={paymentMethod === 'online'}
            onSelect={() => setPaymentMethod('online')}
          />
        </View>

        {/* Card Details Section */}
        {paymentMethod === 'card' && (
          <View style={styles.card}>
            <Text style={styles.inputLabel}>Card Number (Last 4 digits)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 4242"
              placeholderTextColor={COLORS.muted}
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="numeric"
              maxLength={4}
            />
            <Text style={styles.inputLabel}>Card Brand</Text>
            <View style={styles.brandSelector}>
              <BrandOption label="Visa" selected={cardBrand === 'Visa'} onSelect={() => setCardBrand('Visa')} />
              <BrandOption label="Mastercard" selected={cardBrand === 'Mastercard'} onSelect={() => setCardBrand('Mastercard')} />
              <BrandOption label="Amex" selected={cardBrand === 'Amex'} onSelect={() => setCardBrand('Amex')} />
            </View>
          </View>
        )}

        <Text style={styles.termsText}>
          By clicking proceed, you agree to our Terms and Conditions. Bookings once confirmed cannot be cancelled within 2 hours of showtime.
        </Text>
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

function PaymentOption({ id, label, icon, selected, onSelect }) {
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

function BrandOption({ label, selected, onSelect }) {
  return (
    <TouchableOpacity 
      style={[styles.brandOption, selected && styles.brandOptionSelected]}
      onPress={onSelect}
    >
      <Text style={[styles.brandLabel, selected && styles.brandLabelSelected]}>{label}</Text>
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
  movieTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontFamily: 'CinzelBold',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  infoText: {
    color: COLORS.muted,
    fontSize: 14,
    fontFamily: 'CinzelRegular',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  badge: {
    backgroundColor: COLORS.input,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeText: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  sectionTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontFamily: 'CinzelBold',
    marginBottom: 12,
  },
  seatPillContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  seatPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  seatPillText: {
    color: COLORS.text,
    fontSize: 12,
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
  brandSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  brandOption: {
    flex: 1,
    backgroundColor: COLORS.input,
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  brandOptionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
  },
  brandLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  brandLabelSelected: {
    color: COLORS.primary,
  },
  termsText: {
    color: COLORS.muted,
    fontSize: 11,
    fontFamily: 'CinzelRegular',
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 20,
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
  promoInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  applyBtn: {
    backgroundColor: '#4caf50',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyBtnDisabled: {
    backgroundColor: '#2e7d32',
    opacity: 0.5,
  },
  applyBtnText: {
    color: '#fff',
    fontFamily: 'CinzelBold',
    fontSize: 12,
  },
  appliedText: {
    color: '#4caf50',
    fontSize: 12,
    fontFamily: 'CinzelBold',
    marginTop: 8,
  },
});
