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
  Modal,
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
  pending: '#FFC107',
  confirmed: '#4CAF50',
  cancelled: '#e50914',
  completed: '#9E9E9E',
};

const TABS = ['All', 'Pending', 'Confirmed', 'Cancelled', 'Completed'];

const PAYMENT_FILTER_OPTIONS = [
  { id: 'all', label: 'All payments' },
  { id: 'pending', label: 'Pending' },
  { id: 'paid', label: 'Paid' },
  { id: 'failed', label: 'Failed' },
  { id: 'refunded', label: 'Refunded' },
];

export default function AdminBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [actionsBooking, setActionsBooking] = useState(null);

  const fetchBookings = async () => {
    try {
      const res = await API.get('/bookings');
      if (res.data.success) {
        setBookings(res.data.data);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchBookings();
    }, [])
  );

  const stats = useMemo(() => {
    const total = bookings.length;
    const confirmed = bookings.filter((b) => b.bookingStatus === 'confirmed').length;
    const pending = bookings.filter((b) => b.bookingStatus === 'pending').length;
    const cancelled = bookings.filter((b) => b.bookingStatus === 'cancelled').length;
    const revenue = bookings
      .filter((b) => b.paymentStatus === 'paid' || b.bookingStatus === 'completed')
      .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);

    return { total, confirmed, pending, cancelled, revenue };
  }, [bookings]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const updateStatus = async (id, status) => {
    try {
      const res = await API.put(`/bookings/${id}/status`, { bookingStatus: status });
      if (res.data.success) {
        Alert.alert('Success', `Booking updated to ${status}`);
        fetchBookings();
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update status');
    }
  };

  const updatePayment = async (id, body) => {
    try {
      const res = await API.put(`/bookings/${id}/payment`, body);
      if (res.data.success) {
        Alert.alert('Success', res.data.message || 'Payment updated');
        fetchBookings();
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update payment');
    }
  };

  const markPaid = (bookingId, paymentMethod) => {
    const paymentId = `ADMIN-${Date.now()}`;
    updatePayment(bookingId, {
      paymentStatus: 'paid',
      paymentId,
      paymentMethod: paymentMethod || 'cash',
    });
  };

  const markPaymentFailed = (bookingId) => {
    Alert.alert(
      'Mark payment failed',
      'Sets payment to failed and booking back to pending (seats stay locked until you cancel or delete).',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark failed',
          style: 'destructive',
          onPress: () => updatePayment(bookingId, { paymentStatus: 'failed' }),
        },
      ]
    );
  };

  const processGatewayRefund = (bookingId, amountLabel) => {
    Alert.alert(
      'Process refund',
      `Create refund for this booking${amountLabel ? ` (${amountLabel})` : ''}? Seats will be released and the booking cancelled.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Refund',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await API.get(`/payments/booking/${bookingId}`);
              const payment = res.data?.data;
              if (!payment?._id) {
                Alert.alert(
                  'No payment record',
                  'Use Cancel booking to release seats, or record payments through checkout so a Payment document exists.'
                );
                return;
              }
              if (payment.paymentStatus !== 'completed') {
                Alert.alert('Cannot refund', 'Payment is not completed.');
                return;
              }
              const refundRes = await API.post(`/payments/refund/${payment._id}`);
              if (refundRes.data.success) {
                Alert.alert('Success', 'Refund processed and booking cancelled.');
                fetchBookings();
              }
            } catch (error) {
              Alert.alert('Error', error.response?.data?.message || 'Refund failed');
            }
          },
        },
      ]
    );
  };

  const confirmCancel = (id) => {
    Alert.alert(
      'Cancel booking',
      'Releases seats, decrements showtime capacity, and marks payment refunded if it was paid (booking ledger only if no gateway refund).',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Cancel booking', style: 'destructive', onPress: () => updateStatus(id, 'cancelled') },
      ]
    );
  };

  const promptMarkPaid = (bookingId) => {
    Alert.alert('Record payment & confirm', 'How was this booking paid?', [
      { text: 'Cash', onPress: () => markPaid(bookingId, 'cash') },
      { text: 'Card', onPress: () => markPaid(bookingId, 'card') },
      { text: 'Online', onPress: () => markPaid(bookingId, 'online') },
      { text: 'Dismiss', style: 'cancel' },
    ]);
  };

  const deleteBooking = (item) => {
    const id = item._id;
    Alert.alert(
      'Delete booking',
      'Removes the record. Only allowed for non-completed bookings. Pending bookings release seats first.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              const res = await API.delete(`/bookings/${id}`);
              if (res.data.success) {
                Alert.alert('Success', 'Booking deleted');
                fetchBookings();
              }
            } catch (error) {
              Alert.alert('Error', error.response?.data?.message || 'Failed to delete');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const filteredBookings = bookings.filter((b) => {
    if (activeTab !== 'All' && b.bookingStatus.toLowerCase() !== activeTab.toLowerCase()) {
      return false;
    }
    if (paymentFilter !== 'all' && (b.paymentStatus || '').toLowerCase() !== paymentFilter) {
      return false;
    }
    return true;
  });

  const seatCodesLine = (item) => {
    const codes = item.seatCodes;
    if (Array.isArray(codes) && codes.length) return codes.join(', ');
    return '—';
  };

  const canDelete = (b) => ['pending', 'cancelled'].includes(b.bookingStatus);

  const openActions = (item) => setActionsBooking(item);
  const closeActions = () => setActionsBooking(null);

  const renderBookingItem = ({ item }) => (
    <View style={styles.bookingCard}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Text style={styles.bookingRefLabel}>BOOKING REF</Text>
          <Text style={styles.bookingNumber}>#{item.bookingNumber}</Text>
          <Text style={styles.userName}>{item.user?.name}</Text>
          <Text style={styles.userEmail}>{item.user?.email}</Text>
        </View>
        <View style={styles.badgeColumn}>
          <StatusBadge status={item.bookingStatus} />
          <PaymentStatusBadge status={item.paymentStatus} />
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={styles.movieTitle}>{item.movie?.title}</Text>
      <View style={styles.infoRow}>
        <Ionicons name="calendar-outline" size={14} color={COLORS.muted} />
        <Text style={styles.infoText}>
          {item.showtime?.date ? new Date(item.showtime.date).toLocaleDateString() : '—'} |{' '}
          {item.showtime?.startTime ?? '—'} | {item.hall?.name ?? '—'}
        </Text>
      </View>

      <View style={styles.infoRow}>
        <Ionicons name="people-outline" size={14} color={COLORS.muted} />
        <Text style={styles.infoText}>
          {item.numberOfSeats} Seats · {seatCodesLine(item)}
        </Text>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.totalAmount}>${item.totalAmount}</Text>
        <View style={styles.actionButtons}>
          {item.bookingStatus === 'pending' && item.paymentStatus !== 'paid' && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.confirmBtn]}
              onPress={() => promptMarkPaid(item._id)}
            >
              <Ionicons name="card-outline" size={18} color="#fff" />
            </TouchableOpacity>
          )}
          {(item.bookingStatus === 'pending' || item.bookingStatus === 'confirmed') && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.cancelBtn]}
              onPress={() => confirmCancel(item._id)}
            >
              <Ionicons name="close" size={18} color="#fff" />
            </TouchableOpacity>
          )}
          {canDelete(item) && !['confirmed', 'completed'].includes(item.bookingStatus) && (
            <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => deleteBooking(item)}>
              <Ionicons name="trash-outline" size={18} color="#fff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionBtn, styles.viewBtn]}
            onPress={() => navigation.navigate('BookingDetail', { bookingId: item._id })}
          >
            <Ionicons name="phone-portrait-outline" size={18} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.manageBtn]} onPress={() => openActions(item)}>
            <Ionicons name="ellipsis-horizontal" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const b = actionsBooking;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking management</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => setFilterModalVisible(true)}>
          <Ionicons name="funnel-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.infoBanner}>
        <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
        <Text style={styles.infoBannerText}>
          References like <Text style={styles.infoEm}>CP…</Text> are created at checkout. Record payments, move statuses,
          process refunds, or remove draft bookings—all seat locks and showtime counts stay in sync with the server.
        </Text>
      </View>

      <View style={styles.statsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
          <StatCard label="Total" value={stats.total} />
          <StatCard label="Confirmed" value={stats.confirmed} color={COLORS.confirmed} />
          <StatCard label="Pending" value={stats.pending} color={COLORS.pending} />
          <StatCard label="Cancelled" value={stats.cancelled} color={COLORS.cancelled} />
          <StatCard label="Revenue" value={`$${stats.revenue.toFixed(0)}`} color={COLORS.primary} large />
        </ScrollView>
      </View>

      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tab, activeTab === tab && styles.activeTab]}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredBookings}
          keyExtractor={(item) => String(item._id)}
          renderItem={renderBookingItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="ticket-outline" size={64} color={COLORS.muted} />
              <Text style={styles.emptyTitle}>No bookings found</Text>
              <Text style={styles.emptySub}>
                {paymentFilter !== 'all'
                  ? 'Try changing payment filters or pull to refresh.'
                  : 'Histories and e-tickets appear here after customers complete checkout.'}
              </Text>
            </View>
          }
        />
      )}

      <Modal visible={filterModalVisible} transparent animationType="fade">
        <View style={styles.modalRoot}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setFilterModalVisible(false)}
          />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Filter by payment</Text>
            {PAYMENT_FILTER_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[styles.modalRow, paymentFilter === opt.id && styles.modalRowActive]}
                onPress={() => {
                  setPaymentFilter(opt.id);
                  setFilterModalVisible(false);
                }}
              >
                <Text style={[styles.modalRowText, paymentFilter === opt.id && styles.modalRowTextActive]}>
                  {opt.label}
                </Text>
                {paymentFilter === opt.id && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <Modal visible={!!b} transparent animationType="slide">
        <View style={styles.modalRoot}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={closeActions} />
          <View style={styles.actionsSheet}>
            <Text style={styles.actionsTitle}>Booking actions</Text>
            {b && (
              <Text style={styles.actionsSub} numberOfLines={1}>
                #{b.bookingNumber} · ${b.totalAmount}
              </Text>
            )}
            <ScrollView style={styles.actionsScroll} showsVerticalScrollIndicator={false}>
              {b && (
                <>
                  <ActionRow
                    icon="document-text-outline"
                    label="Open electronic ticket"
                    onPress={() => {
                      closeActions();
                      navigation.navigate('BookingDetail', { bookingId: b._id });
                    }}
                  />
                  {(b.bookingStatus === 'pending' || b.paymentStatus === 'failed') && b.paymentStatus !== 'paid' && (
                    <ActionRow
                      icon="cash-outline"
                      label="Record payment → paid & confirmed"
                      sub="Issues ADMIN-… reference; use cash, card, or online"
                      onPress={() => {
                        closeActions();
                        promptMarkPaid(b._id);
                      }}
                    />
                  )}
                  {b.paymentStatus === 'pending' && (
                    <ActionRow
                      icon="close-circle-outline"
                      label="Mark payment failed"
                      sub="Booking returns to pending (financial retry)"
                      onPress={() => {
                        closeActions();
                        markPaymentFailed(b._id);
                      }}
                    />
                  )}
                  {b.bookingStatus === 'confirmed' && (
                    <ActionRow
                      icon="checkmark-done-outline"
                      label="Mark show completed"
                      onPress={() => {
                        closeActions();
                        updateStatus(b._id, 'completed');
                      }}
                    />
                  )}
                  {b.paymentStatus === 'paid' && ['pending', 'confirmed'].includes(b.bookingStatus) && (
                    <ActionRow
                      icon="swap-horizontal-outline"
                      label="Process refund (payment record)"
                      sub="Gateway-style refund; cancels booking & releases seats"
                      onPress={() => {
                        closeActions();
                        processGatewayRefund(b._id, `$${b.totalAmount}`);
                      }}
                    />
                  )}
                  {(b.bookingStatus === 'pending' || b.bookingStatus === 'confirmed') && (
                    <ActionRow
                      icon="ban-outline"
                      label="Cancel booking & release seats"
                      destructive
                      onPress={() => {
                        closeActions();
                        confirmCancel(b._id);
                      }}
                    />
                  )}
                  {canDelete(b) && !['confirmed', 'completed'].includes(b.bookingStatus) && (
                    <ActionRow
                      icon="trash-outline"
                      label="Delete booking record"
                      destructive
                      onPress={() => {
                        closeActions();
                        deleteBooking(b);
                      }}
                    />
                  )}
                </>
              )}
            </ScrollView>
            <TouchableOpacity style={styles.actionsClose} onPress={closeActions}>
              <Text style={styles.actionsCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ActionRow({ icon, label, sub, destructive, onPress }) {
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.75}>
      <Ionicons name={icon} size={22} color={destructive ? COLORS.primary : COLORS.text} />
      <View style={styles.actionRowText}>
        <Text style={[styles.actionRowLabel, destructive && { color: COLORS.primary }]}>{label}</Text>
        {sub ? <Text style={styles.actionRowSub}>{sub}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
    </TouchableOpacity>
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
  const key = (status || '').toLowerCase();
  const color = COLORS[key] || COLORS.muted;
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{(status || '—').toUpperCase()}</Text>
    </View>
  );
}

function PaymentStatusBadge({ status }) {
  const key = (status || '').toLowerCase();
  const map = {
    pending: COLORS.pending,
    paid: COLORS.confirmed,
    failed: COLORS.cancelled,
    refunded: '#FFC107',
  };
  const color = map[key] || COLORS.muted;
  return (
    <View style={[styles.paymentBadge, { borderColor: color }]}>
      <Text style={[styles.paymentBadgeText, { color }]}>Pay: {(status || '—').toUpperCase()}</Text>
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
    fontSize: 17,
    fontFamily: 'CinzelBold',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(26,26,46,0.8)',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoBannerText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
    lineHeight: 18,
  },
  infoEm: {
    color: COLORS.primary,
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
  tabContainer: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginHorizontal: 4,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    color: COLORS.muted,
    fontSize: 13,
    fontFamily: 'CinzelBold',
  },
  activeTabText: {
    color: COLORS.primary,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
    flexGrow: 1,
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookingCard: {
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
  },
  cardHeaderLeft: {
    flex: 1,
    paddingRight: 8,
  },
  bookingRefLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
    marginBottom: 2,
  },
  badgeColumn: {
    alignItems: 'flex-end',
    gap: 6,
  },
  bookingNumber: {
    color: COLORS.primary,
    fontSize: 15,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  userName: {
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'CinzelBold',
  },
  userEmail: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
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
  paymentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: 'rgba(26,26,46,0.8)',
  },
  paymentBadgeText: {
    fontSize: 8,
    fontFamily: 'CinzelBold',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  movieTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'CinzelBold',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  infoText: {
    color: COLORS.muted,
    fontSize: 12,
    fontFamily: 'CinzelRegular',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalAmount: {
    color: COLORS.primary,
    fontSize: 20,
    fontFamily: 'CinzelBold',
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-end',
    maxWidth: 200,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtn: {
    backgroundColor: COLORS.confirmed,
  },
  cancelBtn: {
    backgroundColor: COLORS.cancelled,
  },
  deleteBtn: {
    backgroundColor: '#333',
  },
  viewBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  manageBtn: {
    backgroundColor: 'rgba(229,9,20,0.35)',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 18,
    marginTop: 16,
  },
  emptySub: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
  modalRoot: {
    flex: 1,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalSheet: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: '28%',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 8,
  },
  modalTitle: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalRowActive: {
    backgroundColor: 'rgba(229,9,20,0.08)',
  },
  modalRowText: {
    color: COLORS.text,
    fontFamily: 'CinzelRegular',
    fontSize: 15,
  },
  modalRowTextActive: {
    fontFamily: 'CinzelBold',
    color: COLORS.primary,
  },
  actionsSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxHeight: '72%',
    paddingBottom: 24,
  },
  actionsTitle: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 18,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  actionsSub: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  actionsScroll: {
    maxHeight: 360,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  actionRowText: {
    flex: 1,
  },
  actionRowLabel: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
  },
  actionRowSub: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 11,
    marginTop: 2,
  },
  actionsClose: {
    marginTop: 8,
    marginHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionsCloseText: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
  },
});
