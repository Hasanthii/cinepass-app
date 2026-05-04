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
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../../services/api';

/** Max receipt image size (bytes) for online payment proof */
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

const ALLOWED_RECEIPT_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/heic',
  'image/heif',
  'image/webp',
]);

/**
 * @returns {string|null} Error message, or null if valid
 */
function validateReceiptAsset(asset) {
  if (asset.fileSize != null && typeof asset.fileSize === 'number' && asset.fileSize > MAX_RECEIPT_BYTES) {
    const mb = (asset.fileSize / (1024 * 1024)).toFixed(1);
    return `File is too large (${mb} MB). Maximum size is 5 MB.`;
  }

  const mime = (asset.mimeType || '').toLowerCase().trim();
  if (mime) {
    if (!ALLOWED_RECEIPT_MIME.has(mime)) {
      return 'Please upload a JPEG, PNG, HEIC, or WebP image.';
    }
    return null;
  }

  const uri = asset.uri || '';
  const lower = uri.toLowerCase();
  const extMatch = lower.match(/\.([a-z0-9]+)(\?|#|$)/i);
  const ext = extMatch ? extMatch[1] : '';
  if (['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp'].includes(ext)) {
    return null;
  }

  // Picker was restricted to images; some URIs (e.g. iOS ph://) omit mime/extension
  if (/^(file|content|ph|assets-library):/i.test(uri)) {
    return null;
  }

  return 'Please upload a JPEG, PNG, HEIC, or WebP image.';
}

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  input: 'rgba(26, 26, 46, 0.9)',
  primary: '#e50914',
  text: '#ffffff',
  muted: '#a0a0a0',
  border: 'rgba(255,255,255,0.1)',
  success: '#4caf50',
  warning: '#FFC107',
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
  } = route.params;

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cvv, setCvv] = useState('');
  const [billUploaded, setBillUploaded] = useState(false);
  const [loading, setLoading] = useState(false);

  // Promo state
  const [promoCode, setPromoCode] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState(null); // { promoCode, discountAmount, promotionTitle }

  const subtotal = totalAmount;
  const discountAmount = appliedPromo?.discountAmount || 0;
  const finalAmount = subtotal - discountAmount;

  // ── Promo Code ────────────────────────────────────────────────────────────
  const handleApplyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return Alert.alert('Error', 'Please enter a promo code.');
    if (appliedPromo?.promoCode === code)
      return Alert.alert('Already Applied', 'This promo code is already applied.');

    try {
      setPromoLoading(true);
      const stored = await AsyncStorage.getItem('user');
      const user = stored ? JSON.parse(stored) : null;

      const res = await API.post('/promotions/validate', {
        promoCode: code,
        userId: user?._id,
        ticketCount: selectedSeats.length,
        totalAmount: subtotal,
      });

      if (res.data.success) {
        const { discountAmount: disc, promotion } = res.data.data;
        setAppliedPromo({
          promoCode: code,
          discountAmount: disc,
          promotionTitle: promotion.title,
          promotionType: promotion.type,
          discountValue: promotion.discountValue,
        });
        setPromoCode('');
        Alert.alert('🎉 Promo Applied!', `${promotion.title} — You saved $${disc.toFixed(2)}`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid promo code.';
      Alert.alert('Promo Error', msg);
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
  };

  const pickPaymentReceipt = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to upload your payment receipt.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const validationError = validateReceiptAsset(result.assets[0]);
    if (validationError) {
      Alert.alert('Invalid file', validationError);
      return;
    }

    setBillUploaded(true);
    Alert.alert('✓ Uploaded', 'Your bill has been uploaded.');
  };

  // ── Payment ───────────────────────────────────────────────────────────────
  const handleProceedToPayment = async () => {
    // Validation
    if (paymentMethod === 'card') {
      if (!cardHolderName.trim()) return Alert.alert('Error', 'Please enter the card holder name.');
      if (cardNumber.replace(/\s/g, '').length < 12)
        return Alert.alert('Error', 'Please enter a valid card number.');
      if (!cvv || cvv.length < 3) return Alert.alert('Error', 'Please enter a valid CVV.');
    } else if (paymentMethod === 'online' && !billUploaded) {
      return Alert.alert('Error', 'Please upload your payment bill receipt first.');
    }

    try {
      setLoading(true);

      // 1. Create Booking (backend computes discounted total itself)
      const bookingRes = await API.post('/bookings', {
        movieId,
        showtimeId,
        hallId,
        seatIds: selectedSeats.map((s) => s._id),
        pricePerSeat,
        discountAmount,
        appliedPromo: appliedPromo?.promoCode || null,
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
        paymentData.cardLastFour = cardNumber.replace(/\s/g, '').slice(-4);
        paymentData.cardBrand = 'Visa';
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

  const formatCardNumber = (text) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 16);
    return cleaned.replace(/(.{4})/g, '$1 ').trim();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Order Summary ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <Text style={styles.movieTitle} numberOfLines={1}>{movieTitle}</Text>
          <View style={styles.movieMeta}>
            <Ionicons name="videocam-outline" size={13} color={COLORS.muted} />
            <Text style={styles.metaText}>{hallName}  •  {showtime}</Text>
          </View>
          <View style={styles.movieMeta}>
            <Ionicons name="calendar-outline" size={13} color={COLORS.muted} />
            <Text style={styles.metaText}>{showDate}</Text>
          </View>

          <View style={styles.divider} />

          {/* Seat pills */}
          <View style={styles.seatPillContainer}>
            {selectedSeats.map((seat) => (
              <View key={seat._id} style={styles.seatPill}>
                <Text style={styles.seatPillText}>{seat.seatCode}</Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          {/* Price breakdown */}
          <PriceRow label={`Subtotal (${selectedSeats.length} seat${selectedSeats.length > 1 ? 's' : ''})`} value={`$${subtotal.toFixed(2)}`} />

          {discountAmount > 0 && (
            <PriceRow
              label={`Discount (${appliedPromo.promoCode})`}
              value={`-$${discountAmount.toFixed(2)}`}
              valueColor={COLORS.success}
            />
          )}

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalValue}>${finalAmount.toFixed(2)}</Text>
          </View>
        </View>

        {/* ── Promo Code ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Promo Code</Text>

          {appliedPromo ? (
            <View style={styles.appliedPromoBox}>
              <View style={styles.appliedPromoLeft}>
                <Ionicons name="pricetag" size={20} color={COLORS.success} />
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.appliedPromoTitle}>{appliedPromo.promotionTitle}</Text>
                  <Text style={styles.appliedPromoSaving}>
                    You saved ${appliedPromo.discountAmount.toFixed(2)} with <Text style={{ color: COLORS.success }}>{appliedPromo.promoCode}</Text>
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={handleRemovePromo}>
                <Ionicons name="close-circle" size={22} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.promoInputRow}>
              <TextInput
                style={styles.promoInput}
                placeholder="Enter promo code"
                placeholderTextColor={COLORS.muted}
                value={promoCode}
                onChangeText={(t) => setPromoCode(t.toUpperCase())}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={[styles.promoBtn, promoLoading && { opacity: 0.6 }]}
                onPress={handleApplyPromo}
                disabled={promoLoading}
              >
                {promoLoading ? (
                  <ActivityIndicator size="small" color={COLORS.text} />
                ) : (
                  <Text style={styles.promoBtnText}>Apply</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ── Payment Methods ── */}
        <Text style={styles.paymentSectionLabel}>Payment Method</Text>
        <View style={styles.paymentSelector}>
          <PaymentOption
            label="Card"
            icon="card-outline"
            selected={paymentMethod === 'card'}
            onSelect={() => setPaymentMethod('card')}
          />
          <PaymentOption
            label="Cash"
            icon="cash-outline"
            selected={paymentMethod === 'cash'}
            onSelect={() => setPaymentMethod('cash')}
          />
          <PaymentOption
            label="Online"
            icon="cloud-upload-outline"
            selected={paymentMethod === 'online'}
            onSelect={() => setPaymentMethod('online')}
          />
        </View>

        {/* ── Card Form ── */}
        {paymentMethod === 'card' && (
          <View style={styles.card}>
            <InputLabel label="Card Holder Name" />
            <TextInput
              style={styles.input}
              placeholder="e.g. John Doe"
              placeholderTextColor={COLORS.muted}
              value={cardHolderName}
              onChangeText={setCardHolderName}
            />
            <InputLabel label="Card Number" />
            <TextInput
              style={styles.input}
              placeholder="4242 4242 4242 4242"
              placeholderTextColor={COLORS.muted}
              value={cardNumber}
              onChangeText={(t) => setCardNumber(formatCardNumber(t))}
              keyboardType="numeric"
              maxLength={19}
            />
            <InputLabel label="CVV" />
            <TextInput
              style={[styles.input, { marginBottom: 0 }]}
              placeholder="123"
              placeholderTextColor={COLORS.muted}
              value={cvv}
              onChangeText={setCvv}
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
            />
          </View>
        )}

        {/* ── Cash Info ── */}
        {paymentMethod === 'cash' && (
          <View style={[styles.card, styles.centeredCard]}>
            <Ionicons name="cash-outline" size={52} color={COLORS.success} />
            <Text style={styles.cashTitle}>Pay at Counter</Text>
            <Text style={styles.cashSubtitle}>
              Please bring exactly <Text style={{ color: COLORS.text, fontFamily: 'CinzelBold' }}>${finalAmount.toFixed(2)}</Text> to the ticket counter to complete your booking.
            </Text>
          </View>
        )}

        {/* ── Online / Bill Upload ── */}
        {paymentMethod === 'online' && (
          <View style={styles.card}>
            <InputLabel label="Upload Payment Bill (Receipt)" />
            <Text style={styles.onlineNote}>
              Transfer <Text style={{ color: COLORS.text, fontFamily: 'CinzelBold' }}>${finalAmount.toFixed(2)}</Text> and upload the transaction screenshot below. JPEG, PNG, HEIC, or WebP, up to 5 MB.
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
              <TouchableOpacity style={styles.uploadBtn} onPress={pickPaymentReceipt}>
                <Ionicons name="cloud-upload-outline" size={28} color={COLORS.muted} />
                <Text style={styles.uploadBtnText}>Tap to Choose File</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Bottom padding for footer */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerAmountRow}>
          <Text style={styles.footerAmountLabel}>Total</Text>
          <Text style={styles.footerAmountValue}>${finalAmount.toFixed(2)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.proceedBtn, loading && { opacity: 0.7 }]}
          onPress={handleProceedToPayment}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.text} />
          ) : (
            <Text style={styles.proceedBtnText}>CONFIRM PAYMENT</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function PaymentOption({ label, icon, selected, onSelect }) {
  return (
    <TouchableOpacity
      style={[styles.paymentOption, selected && styles.paymentOptionSelected]}
      onPress={onSelect}
    >
      <Ionicons name={icon} size={26} color={selected ? COLORS.primary : COLORS.muted} />
      <Text style={[styles.paymentLabel, selected && styles.paymentLabelSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

function PriceRow({ label, value, valueColor }) {
  return (
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>{label}</Text>
      <Text style={[styles.priceValue, valueColor && { color: valueColor }]}>{value}</Text>
    </View>
  );
}

function InputLabel({ label }) {
  return <Text style={styles.inputLabel}>{label}</Text>;
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { padding: 4 },
  headerTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  scrollContent: { padding: 16 },

  // Cards
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  centeredCard: { alignItems: 'center', paddingVertical: 32 },
  sectionTitle: {
    color: COLORS.primary,
    fontSize: 13,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
    marginBottom: 10,
  },
  movieTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontFamily: 'CinzelBold',
    marginBottom: 6,
  },
  movieMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  metaText: { color: COLORS.muted, fontSize: 13, fontFamily: 'CinzelRegular' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },

  // Seat pills
  seatPillContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  seatPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  seatPillText: { color: COLORS.text, fontSize: 12, fontFamily: 'CinzelBold' },

  // Price rows
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  priceLabel: { color: COLORS.muted, fontSize: 14, fontFamily: 'CinzelRegular' },
  priceValue: { color: COLORS.text, fontSize: 14, fontFamily: 'CinzelBold' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: COLORS.text, fontSize: 16, fontFamily: 'CinzelBold' },
  totalValue: { color: COLORS.primary, fontSize: 26, fontFamily: 'CinzelBold' },

  // Promo
  promoInputRow: { flexDirection: 'row', gap: 10 },
  promoInput: {
    flex: 1,
    backgroundColor: COLORS.input,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    letterSpacing: 2,
  },
  promoBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  promoBtnText: { color: COLORS.text, fontFamily: 'CinzelBold', fontSize: 13 },
  appliedPromoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 12,
    padding: 12,
  },
  appliedPromoLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  appliedPromoTitle: { color: COLORS.text, fontFamily: 'CinzelBold', fontSize: 14 },
  appliedPromoSaving: { color: COLORS.muted, fontFamily: 'CinzelRegular', fontSize: 12, marginTop: 2 },

  // Payment selector
  paymentSectionLabel: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
    marginBottom: 10,
    marginLeft: 2,
  },
  paymentSelector: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  paymentOption: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  paymentOptionSelected: { borderColor: COLORS.primary, backgroundColor: 'rgba(229,9,20,0.06)' },
  paymentLabel: { color: COLORS.muted, fontSize: 12, fontFamily: 'CinzelBold' },
  paymentLabelSelected: { color: COLORS.primary },

  // Form inputs
  inputLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontFamily: 'CinzelBold',
    marginBottom: 8,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: COLORS.input,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  // Cash
  cashTitle: { color: COLORS.text, fontFamily: 'CinzelBold', fontSize: 20, marginTop: 14 },
  cashSubtitle: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },

  // Online / upload
  onlineNote: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 20,
  },
  uploadBtn: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 10,
  },
  uploadBtnText: { color: COLORS.muted, fontFamily: 'CinzelBold', fontSize: 13 },
  uploadSuccessBox: {
    backgroundColor: 'rgba(76,175,80,0.1)',
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  uploadSuccessText: { color: COLORS.success, fontFamily: 'CinzelBold', fontSize: 14 },
  removeText: { color: COLORS.primary, fontFamily: 'CinzelRegular', fontSize: 12 },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 24,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  footerAmountLabel: { color: COLORS.muted, fontFamily: 'CinzelBold', fontSize: 13 },
  footerAmountValue: { color: COLORS.primary, fontFamily: 'CinzelBold', fontSize: 22 },
  proceedBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  proceedBtnText: {
    color: COLORS.text,
    fontSize: 15,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
});
