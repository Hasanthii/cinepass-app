import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import { paymentAPI } from '../../services/api';

export default function CancellationScreen({ route, navigation }) {
  const { booking } = route.params;
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [cancellationData, setCancellationData] = useState(null);

  // Calculate cancellation details
  const calculateCancellation = () => {
    const showDate = new Date(booking.showDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysUntilShow = Math.ceil((showDate - today) / (1000 * 60 * 60 * 24));

    let chargePercentage = 0;
    if (daysUntilShow === 0) {
      chargePercentage = 0.5;
    } else if (daysUntilShow === 1) {
      chargePercentage = 0.25;
    } else if (daysUntilShow >= 2) {
      chargePercentage = 0.1;
    }

    const cancellationCharge = Math.ceil(booking.totalPrice * chargePercentage * 100) / 100;
    const refundAmount = booking.totalPrice - cancellationCharge;

    return { daysUntilShow, chargePercentage, cancellationCharge, refundAmount };
  };

  const details = calculateCancellation();

  const handleCancellation = async () => {
    if (!reason.trim()) {
      Alert.alert('Error', 'Please enter a reason for cancellation');
      return;
    }

    setProcessing(true);
    try {
      const response = await paymentAPI.cancelBooking(booking._id, reason);
      setProcessing(false);

      setCancellationData(response.data);

      Alert.alert('✅ Cancellation Processed', `Refund of ₹${details.refundAmount} will be transferred to your account within 3-5 business days`, [
        {
          text: 'OK',
          onPress: () => navigation.navigate('Bookings'),
        },
      ]);
    } catch (error) {
      setProcessing(false);
      Alert.alert('❌ Cancellation Failed', error.response?.data?.message || 'Could not process cancellation');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cancel Booking</Text>
        <View />
      </View>

      {/* Warning */}
      <View style={styles.warningBox}>
        <Text style={styles.warningTitle}>⚠️ Permanent Cancellation</Text>
        <Text style={styles.warningText}>This action cannot be undone. Your booking will be cancelled and a refund will be processed.</Text>
      </View>

      {/* Cancellation Charges */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cancellation Charges</Text>
        <View style={styles.chargeBox}>
          <View style={styles.chargeInfo}>
            <Text style={styles.chargeLabel}>Days until show:</Text>
            <Text style={styles.chargeValue}>{details.daysUntilShow} days</Text>
          </View>
          <View style={styles.chargeInfo}>
            <Text style={styles.chargeLabel}>Charge percentage:</Text>
            <Text style={styles.chargeValue}>{(details.chargePercentage * 100).toFixed(0)}%</Text>
          </View>
        </View>
      </View>

      {/* Refund Breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Refund Calculation</Text>
        <View style={styles.refundBox}>
          <View style={styles.refundRow}>
            <Text style={styles.refundLabel}>Original Price:</Text>
            <Text style={styles.refundValue}>₹{booking.totalPrice}</Text>
          </View>
          <View style={styles.refundRow}>
            <Text style={styles.refundLabel}>Cancellation Charge ({(details.chargePercentage * 100).toFixed(0)}%):</Text>
            <Text style={[styles.refundValue, styles.refundCharge]}>-₹{details.cancellationCharge}</Text>
          </View>
          <View style={[styles.refundRow, styles.refundDivider]}>
            <Text style={styles.refundTotal}>Refund Amount:</Text>
            <Text style={styles.refundTotalValue}>₹{details.refundAmount}</Text>
          </View>
        </View>
      </View>

      {/* Refund Info */}
      <View style={styles.section}>
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>💰 Refund Information</Text>
          <Text style={styles.infoText}>Refund Method: Original payment method</Text>
          <Text style={styles.infoText}>Processing Time: 3-5 business days</Text>
          <Text style={styles.infoText}>Refund ID: Will be generated after confirmation</Text>
        </View>
      </View>

      {/* Cancellation Reason */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reason for Cancellation *</Text>
        <TextInput
          style={styles.reasonInput}
          placeholder="Please tell us why you're cancelling..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={4}
          value={reason}
          onChangeText={setReason}
        />
      </View>

      {/* Buttons */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.confirmBtn, loading && styles.disabled]}
          onPress={handleCancellation}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.confirmBtnText}>Confirm Cancellation</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.keepBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.keepBtnText}>Keep Booking</Text>
        </TouchableOpacity>
      </View>

      {/* Processing Modal */}
      <Modal visible={processing} transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.modalText}>Processing Cancellation...</Text>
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
  warningBox: { backgroundColor: '#FFEBEE', padding: SPACING.lg, margin: SPACING.lg, borderRadius: RADIUS.lg, borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  warningTitle: { color: '#c62828', fontWeight: 'bold', fontSize: FONTS.md, marginBottom: SPACING.sm },
  warningText: { color: '#d32f2f', fontSize: FONTS.sm },
  section: { padding: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  sectionTitle: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.lg, marginBottom: SPACING.lg },
  chargeBox: { backgroundColor: COLORS.card, padding: SPACING.lg, borderRadius: RADIUS.lg },
  chargeInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.lg },
  chargeLabel: { color: COLORS.textMuted, fontSize: FONTS.md },
  chargeValue: { color: COLORS.primary, fontWeight: 'bold', fontSize: FONTS.md },
  refundBox: { backgroundColor: COLORS.card, padding: SPACING.lg, borderRadius: RADIUS.lg },
  refundRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.lg },
  refundLabel: { color: COLORS.textMuted, fontSize: FONTS.md },
  refundValue: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.md },
  refundCharge: { color: COLORS.primary },
  refundDivider: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTopMargin: SPACING.lg },
  refundTotal: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.lg },
  refundTotalValue: { color: '#4CAF50', fontWeight: 'bold', fontSize: FONTS.lg },
  infoBox: { backgroundColor: COLORS.card, padding: SPACING.lg, borderRadius: RADIUS.lg, borderLeftWidth: 4, borderLeftColor: '#4CAF50' },
  infoTitle: { color: COLORS.white, fontWeight: 'bold', marginBottom: SPACING.lg },
  infoText: { color: COLORS.textLight, marginBottom: SPACING.md, fontSize: FONTS.sm },
  reasonInput: { backgroundColor: COLORS.input, color: COLORS.white, padding: SPACING.lg, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, textAlignVertical: 'top', fontSize: FONTS.md },
  confirmBtn: { backgroundColor: COLORS.primary, paddingVertical: SPACING.lg, borderRadius: RADIUS.lg, alignItems: 'center', marginBottom: SPACING.lg },
  confirmBtnText: { color: 'white', fontWeight: 'bold', fontSize: FONTS.lg },
  keepBtn: { backgroundColor: COLORS.card, paddingVertical: SPACING.lg, borderRadius: RADIUS.lg, alignItems: 'center', borderWidth: 2, borderColor: COLORS.border },
  keepBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: FONTS.lg },
  disabled: { opacity: 0.6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: COLORS.card, padding: SPACING.xl, borderRadius: RADIUS.lg, alignItems: 'center' },
  modalText: { color: COLORS.white, marginTop: SPACING.lg, fontSize: FONTS.md },
});
