import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Modal } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import { paymentAPI } from '../../services/api';

export default function PaymentScreen({ route, navigation }) {
  const { booking } = route.params;
  const [selectedGateway, setSelectedGateway] = useState('razorpay');
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const gateways = {
    razorpay: { name: 'Razorpay', fee: 0.02, icon: '💳' },
    stripe: { name: 'Stripe', fee: 0.029, icon: '💳' },
    paypal: { name: 'PayPal', fee: 0.034, icon: '💳' },
    card: { name: 'Credit/Debit Card', fee: 0.025, icon: '💳' },
  };

  const gateway = gateways[selectedGateway];
  const transactionFee = Math.ceil(booking.totalPrice * gateway.fee * 100) / 100;
  const totalAmount = booking.totalPrice + transactionFee;

  const handlePayment = async () => {
    setProcessing(true);
    try {
      // Create order
      const orderResponse = await paymentAPI.createOrder(booking._id, selectedGateway);
      const { orderId } = orderResponse.data;

      // Simulate payment
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Verify payment
      await paymentAPI.verifyPayment(booking._id, orderId, `TXN_${orderId}`, 'success');

      setProcessing(false);
      Alert.alert('✅ Payment Successful', `Payment of ₹${totalAmount} completed!`, [
        {
          text: 'Continue',
          onPress: () => navigation.navigate('Bookings'),
        },
      ]);
    } catch (error) {
      setProcessing(false);
      Alert.alert('❌ Payment Failed', error.response?.data?.message || 'Payment could not be processed');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment</Text>
        <View />
      </View>

      {/* Booking Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Booking Summary</Text>
        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Movie:</Text>
            <Text style={styles.summaryValue}>{booking.movieTitle}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Theatre:</Text>
            <Text style={styles.summaryValue}>{booking.theatreLocation}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Date:</Text>
            <Text style={styles.summaryValue}>{new Date(booking.showDate).toLocaleDateString()}</Text>
          </View>
          <View style={[styles.summaryRow, styles.divider]}>
            <Text style={styles.summaryLabel}>Base Price:</Text>
            <Text style={styles.summaryValue}>₹{booking.totalPrice}</Text>
          </View>
        </View>
      </View>

      {/* Gateway Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Select Payment Method</Text>
        {Object.entries(gateways).map(([key, gw]) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.gatewayOption,
              selectedGateway === key && styles.gatewaySelected,
            ]}
            onPress={() => setSelectedGateway(key)}
          >
            <View style={styles.radioButton}>
              {selectedGateway === key && <View style={styles.radioInner} />}
            </View>
            <View style={styles.gatewayInfo}>
              <Text style={styles.gatewayName}>{gw.name}</Text>
              <Text style={styles.gatewayFee}>{(gw.fee * 100).toFixed(1)}% transaction fee</Text>
            </View>
            <Text style={styles.gatewayIcon}>{gw.icon}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Cancellation Policy */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>⚠️ Cancellation Policy</Text>
        <View style={styles.policyBox}>
          <Text style={styles.policyText}>After payment, cancellation charges will apply:</Text>
          <View style={styles.policyItem}>
            <Text style={styles.policyDay}>Same Day:</Text>
            <Text style={styles.policyCharge}>50% charge (50% refund)</Text>
          </View>
          <View style={styles.policyItem}>
            <Text style={styles.policyDay}>1 day before:</Text>
            <Text style={styles.policyCharge}>25% charge (75% refund)</Text>
          </View>
          <View style={styles.policyItem}>
            <Text style={styles.policyDay}>2+ days before:</Text>
            <Text style={styles.policyCharge}>10% charge (90% refund)</Text>
          </View>
        </View>
      </View>

      {/* Price Breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Price Breakdown</Text>
        <View style={styles.priceBox}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Ticket Price:</Text>
            <Text style={styles.priceValue}>₹{booking.totalPrice}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>{gateway.name} Fee ({(gateway.fee * 100).toFixed(1)}%):</Text>
            <Text style={styles.priceValue}>₹{transactionFee}</Text>
          </View>
          <View style={[styles.priceRow, styles.priceDivider]}>
            <Text style={styles.priceTotal}>Total Amount:</Text>
            <Text style={styles.priceTotalValue}>₹{totalAmount}</Text>
          </View>
        </View>
      </View>

      {/* Payment Button */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.paymentBtn, loading && styles.disabled]}
          onPress={handlePayment}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.paymentBtnText}>Proceed to Payment - ₹{totalAmount}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Processing Modal */}
      <Modal visible={processing} transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.modalText}>Processing Payment...</Text>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg, backgroundColor: COLORS.card, paddingTop: SPACING.xl },
  backBtn: { color: COLORS.primary, fontWeight: 'bold', fontSize: FONTS.md },
  headerTitle: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.lg },
  section: { padding: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  sectionTitle: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.lg, marginBottom: SPACING.lg },
  summaryBox: { backgroundColor: COLORS.card, padding: SPACING.lg, borderRadius: RADIUS.lg },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.md },
  summaryLabel: { color: COLORS.textMuted, fontSize: FONTS.md },
  summaryValue: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.md },
  divider: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTopMargin: SPACING.md },
  gatewayOption: { flexDirection: 'row', alignItems: 'center', padding: SPACING.lg, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, marginBottom: SPACING.md, borderWidth: 2, borderColor: COLORS.border },
  gatewaySelected: { borderColor: COLORS.primary, backgroundColor: 'rgba(229, 9, 20, 0.1)' },
  radioButton: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: COLORS.primary, marginRight: SPACING.lg, justifyContent: 'center', alignItems: 'center' },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.primary },
  gatewayInfo: { flex: 1 },
  gatewayName: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.md, marginBottom: SPACING.sm },
  gatewayFee: { color: COLORS.textMuted, fontSize: FONTS.sm },
  gatewayIcon: { fontSize: FONTS.lg },
  policyBox: { backgroundColor: COLORS.card, padding: SPACING.lg, borderRadius: RADIUS.lg, borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  policyText: { color: COLORS.textLight, marginBottom: SPACING.lg, fontSize: FONTS.sm },
  policyItem: { marginBottom: SPACING.md },
  policyDay: { color: COLORS.primary, fontWeight: 'bold', marginBottom: SPACING.sm },
  policyCharge: { color: COLORS.textMuted, fontSize: FONTS.sm },
  priceBox: { backgroundColor: COLORS.card, padding: SPACING.lg, borderRadius: RADIUS.lg },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.md },
  priceLabel: { color: COLORS.textMuted, fontSize: FONTS.md },
  priceValue: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.md },
  priceDivider: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTopMargin: SPACING.md },
  priceTotal: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.lg },
  priceTotalValue: { color: COLORS.primary, fontWeight: 'bold', fontSize: FONTS.lg },
  paymentBtn: { backgroundColor: COLORS.primary, paddingVertical: SPACING.lg, borderRadius: RADIUS.lg, alignItems: 'center', marginTop: SPACING.lg },
  paymentBtnText: { color: 'white', fontWeight: 'bold', fontSize: FONTS.lg },
  disabled: { opacity: 0.6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: COLORS.card, padding: SPACING.xl, borderRadius: RADIUS.lg, alignItems: 'center' },
  modalText: { color: COLORS.white, marginTop: SPACING.lg, fontSize: FONTS.md },
});
