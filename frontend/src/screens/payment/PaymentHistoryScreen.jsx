import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';

const PaymentHistoryScreen = ({ navigation }) => {
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState({ total: 0, completed: 0, failed: 0, refunded: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPayments = async () => {
    try {
      const response = await API.get('/payments');
      if (response.data.success) {
        const data = response.data.data;
        setPayments(data);
        
        const newStats = data.reduce((acc, p) => {
          acc.total++;
          acc[p.paymentStatus]++;
          if (p.paymentStatus === 'completed') acc.revenue += p.amount;
          return acc;
        }, { total: 0, completed: 0, failed: 0, refunded: 0, revenue: 0 });
        setStats(newStats);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to fetch payment history');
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

  const handleRefund = (paymentId, amount) => {
    Alert.alert(
      "Confirm Refund",
      `Are you sure you want to refund $${amount}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Refund", 
          style: "destructive",
          onPress: async () => {
            try {
              const res = await API.post(`/payments/refund/${paymentId}`);
              if (res.data.success) {
                Alert.alert("Success", "Refund processed");
                fetchPayments();
              }
            } catch (err) {
              Alert.alert("Error", err.response?.data?.message || "Refund failed");
            }
          }
        }
      ]
    );
  };

  const getMethodIcon = (method) => {
    switch (method) {
      case 'card': return 'card-outline';
      case 'cash': return 'cash-outline';
      case 'online': return 'phone-portrait-outline';
      default: return 'help-circle-outline';
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.paymentCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.txnId}>{item.transactionId || 'NO-TXN-ID'}</Text>
        <View style={[styles.statusBadge, { backgroundColor: item.paymentStatus === 'completed' ? '#4CAF50' : item.paymentStatus === 'failed' ? '#e50914' : '#FFC107' }]}>
          <Text style={styles.statusText}>{item.paymentStatus.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>USER</Text>
            <Text style={styles.value}>{item.user?.name || 'Guest'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.label}>AMOUNT</Text>
            <Text style={styles.amountText}>${item.amount}</Text>
          </View>
        </View>

        <View style={styles.row}>
          <View>
            <Text style={styles.label}>BOOKING REF</Text>
            <Text style={styles.value}>#{item.booking?.bookingNumber || 'N/A'}</Text>
          </View>
          <View style={styles.methodRow}>
            <Ionicons name={getMethodIcon(item.paymentMethod)} size={16} color="#a0a0a0" />
            <Text style={styles.methodText}>
              {item.paymentMethod.toUpperCase()} {item.cardLastFour ? `(..${item.cardLastFour})` : ''}
            </Text>
          </View>
        </View>

        <Text style={styles.dateText}>Processed at: {new Date(item.processedAt || item.createdAt).toLocaleString()}</Text>
      </View>

      {item.paymentStatus === 'completed' && (
        <TouchableOpacity 
          style={styles.refundBtn}
          onPress={() => handleRefund(item._id, item.amount)}
        >
          <Text style={styles.refundBtnText}>REFUND TRANSACTION</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment History</Text>
        <Ionicons name="download-outline" size={24} color="white" />
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.revenueCard}>
          <Text style={styles.revLabel}>TOTAL REVENUE</Text>
          <Text style={styles.revValue}>${stats.revenue.toFixed(2)}</Text>
        </View>
        <View style={styles.miniStatsRow}>
          <View style={styles.miniStat}>
            <Text style={styles.mLabel}>Completed</Text>
            <Text style={[styles.mValue, { color: '#4CAF50' }]}>{stats.completed}</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={styles.mLabel}>Failed</Text>
            <Text style={[styles.mValue, { color: '#e50914' }]}>{stats.failed}</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={styles.mLabel}>Refunded</Text>
            <Text style={[styles.mValue, { color: '#FFC107' }]}>{stats.refunded}</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={payments}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchPayments} tintColor="#e50914" />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No payment records yet</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  headerTitle: { color: 'white', fontSize: 20, fontFamily: 'CinzelBold' },
  statsContainer: { paddingHorizontal: 20, marginBottom: 10 },
  revenueCard: { backgroundColor: '#e50914', borderRadius: 16, padding: 20, marginBottom: 15, alignItems: 'center' },
  revLabel: { color: 'white', fontSize: 10, fontFamily: 'CinzelBold', opacity: 0.8 },
  revValue: { color: 'white', fontSize: 32, fontFamily: 'CinzelBold', marginTop: 5 },
  miniStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  miniStat: { flex: 1, backgroundColor: '#1a1a2e', padding: 12, borderRadius: 12, marginHorizontal: 4, alignItems: 'center' },
  mLabel: { color: '#a0a0a0', fontSize: 8, fontFamily: 'CinzelBold', marginBottom: 5 },
  mValue: { color: 'white', fontSize: 16, fontFamily: 'CinzelBold' },
  list: { padding: 20 },
  paymentCard: { backgroundColor: '#1a1a2e', borderRadius: 16, marginBottom: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  txnId: { color: '#a0a0a0', fontSize: 10, fontFamily: 'monospace' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  statusText: { color: 'white', fontSize: 8, fontFamily: 'CinzelBold' },
  cardBody: { padding: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  label: { color: '#a0a0a0', fontSize: 8, fontFamily: 'CinzelBold', marginBottom: 4 },
  value: { color: 'white', fontSize: 13, fontFamily: 'CinzelRegular' },
  amountText: { color: '#e50914', fontSize: 18, fontFamily: 'CinzelBold' },
  methodRow: { flexDirection: 'row', alignItems: 'center' },
  methodText: { color: '#a0a0a0', fontSize: 11, fontFamily: 'CinzelRegular', marginLeft: 6 },
  dateText: { color: '#555', fontSize: 10, fontFamily: 'CinzelRegular', marginTop: 5 },
  refundBtn: { backgroundColor: 'rgba(229, 9, 20, 0.1)', paddingVertical: 12, alignItems: 'center' },
  refundBtnText: { color: '#e50914', fontSize: 11, fontFamily: 'CinzelBold' },
  empty: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: '#a0a0a0', fontFamily: 'CinzelRegular' }
});

export default PaymentHistoryScreen;
