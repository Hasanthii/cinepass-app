import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  primary: '#e50914',
  text: '#ffffff',
  muted: '#a0a0a0',
  border: 'rgba(255,255,255,0.1)',
  completed: '#4CAF50',
  failed: '#e50914',
  refunded: '#FFC107',
  processing: '#2196F3',
};

export default function PaymentHistoryScreen({ navigation }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPayments = async () => {
    try {
      const res = await API.get('/payments');
      if (res.data.success) {
        setPayments(res.data.data);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load payment history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPayments();
    }, [])
  );

  const stats = useMemo(() => {
    const total = payments.length;
    const completed = payments.filter((p) => p.paymentStatus === 'completed').length;
    const failed = payments.filter((p) => p.paymentStatus === 'failed').length;
    const refunded = payments.filter((p) => p.paymentStatus === 'refunded').length;
    const revenue = payments
      .filter((p) => p.paymentStatus === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    return { total, completed, failed, refunded, revenue };
  }, [payments]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPayments();
  };

  const handleRefund = (payment) => {
    Alert.alert(
      'Refund Payment',
      `Refund $${payment.amount} to ${payment.user?.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Refund',
          onPress: async () => {
            try {
              const res = await API.post(`/payments/refund/${payment._id}`);
              if (res.data.success) {
                Alert.alert('Success', 'Payment refunded successfully');
                fetchPayments();
              }
            } catch (error) {
              Alert.alert('Error', error.response?.data?.message || 'Refund failed');
            }
          },
        },
      ]
    );
  };

  const renderPaymentItem = ({ item }) => (
    <View style={styles.paymentCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.txnId}>{item.transactionId || 'N/A'}</Text>
          <Text style={styles.bookingRef}>Booking: #{item.booking?.bookingNumber}</Text>
        </View>
        <StatusBadge status={item.paymentStatus} />
      </View>

      <View style={styles.userInfo}>
        <Ionicons name="person-outline" size={14} color={COLORS.muted} />
        <Text style={styles.userText}>{item.user?.name} ({item.user?.email})</Text>
      </View>

      <View style={styles.movieInfo}>
        <Ionicons name="film-outline" size={14} color={COLORS.muted} />
        <Text style={styles.movieText}>{item.booking?.movie?.title} | {item.booking?.showtime?.date ? new Date(item.booking.showtime.date).toLocaleDateString() : ''}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.cardFooter}>
        <View style={styles.methodRow}>
          <Ionicons 
            name={item.paymentMethod === 'card' ? 'card-outline' : item.paymentMethod === 'cash' ? 'cash-outline' : 'phone-portrait-outline'} 
            size={18} 
            color={COLORS.muted} 
          />
          <Text style={styles.methodText}>
            {item.paymentMethod.toUpperCase()} {item.cardLastFour ? `(**** ${item.cardLastFour})` : ''}
          </Text>
        </View>
        
        <View style={styles.rightFooter}>
          <Text style={styles.amount}>${item.amount}</Text>
          {item.paymentStatus === 'completed' && (
            <TouchableOpacity style={styles.refundBtn} onPress={() => handleRefund(item)}>
              <Text style={styles.refundBtnText}>REFUND</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      
      <Text style={styles.dateText}>Processed: {new Date(item.createdAt).toLocaleString()}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment History</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.statsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
          <StatCard label="Total" value={stats.total} />
          <StatCard label="Completed" value={stats.completed} color={COLORS.completed} />
          <StatCard label="Failed" value={stats.failed} color={COLORS.failed} />
          <StatCard label="Refunded" value={stats.refunded} color={COLORS.refunded} />
          <StatCard label="Revenue" value={`$${stats.revenue}`} color={COLORS.primary} large />
        </ScrollView>
      </View>

      <FlatList
        data={payments}
        keyExtractor={(item) => item._id}
        renderItem={renderPaymentItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No payment records yet</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function StatCard({ label, value, color, large }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color && { color }, large && { fontSize: 18 }]}>{value}</Text>
    </View>
  );
}

function StatusBadge({ status }) {
  const color = COLORS[status.toLowerCase()] || COLORS.muted;
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{status.toUpperCase()}</Text>
    </View>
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
  },
  statsBar: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  statsScroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  statCard: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 100,
    alignItems: 'center',
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  statValue: {
    color: COLORS.text,
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  paymentCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  txnId: {
    color: COLORS.text,
    fontSize: 12,
    fontFamily: 'Courier',
    fontWeight: 'bold',
  },
  bookingRef: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelBold',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: COLORS.text,
    fontSize: 9,
    fontFamily: 'CinzelBold',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  userText: {
    color: COLORS.text,
    fontSize: 13,
    fontFamily: 'CinzelRegular',
  },
  movieInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  movieText: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  methodText: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelBold',
  },
  rightFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  amount: {
    color: COLORS.primary,
    fontSize: 18,
    fontFamily: 'CinzelBold',
  },
  refundBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  refundBtnText: {
    color: COLORS.primary,
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  dateText: {
    color: COLORS.muted,
    fontSize: 10,
    fontFamily: 'CinzelRegular',
    marginTop: 12,
    textAlign: 'right',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
  },
});
