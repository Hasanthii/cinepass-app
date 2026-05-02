import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Alert,
  SafeAreaView,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';
import SeatGrid from '../../components/SeatGrid';

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  primary: '#e50914',
  text: '#ffffff',
  muted: '#a0a0a0',
  border: 'rgba(255,255,255,0.1)',
  available: '#4CAF50',
  booked: '#e50914',
  disabled: '#3a3a4e',
};

function flattenGroupedSeats(grouped) {
  const out = [];
  (Array.isArray(grouped) ? grouped : []).forEach((row) => {
    (Array.isArray(row?.seats) ? row.seats : []).forEach((seat) => out.push(seat));
  });
  return out;
}

export default function SeatManagementScreen({ navigation, route }) {
  const { showtimeId, hallName } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [seats, setSeats] = useState([]);
  const [showtimeInfo, setShowtimeInfo] = useState(null);
  const [working, setWorking] = useState(false);
  const [rowPriceModalVisible, setRowPriceModalVisible] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [editingPrice, setEditingPrice] = useState('');

  const fetchAll = async () => {
    if (!showtimeId) return;
    try {
      setLoading(true);
      const [stRes, seatsRes] = await Promise.all([
        API.get(`/showtimes/${showtimeId}`),
        API.get(`/seats/showtime/${showtimeId}`),
      ]);
      const st = stRes.data?.success ? stRes.data.data : null;
      const seatData = seatsRes.data?.success ? seatsRes.data.data : [];
      setShowtimeInfo(st);
      setSeats(Array.isArray(seatData) ? seatData : []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load seat management data');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAll();
    }, [showtimeId])
  );

  const flatSeats = useMemo(() => flattenGroupedSeats(seats), [seats]);
  const total = flatSeats.length;
  const booked = flatSeats.filter((s) => s.status === 'booked').length;
  const available = total - booked;
  const occupancyPct = total ? Math.round((booked / total) * 100) : 0;

  const canGenerate = useMemo(() => {
    const hallId = showtimeInfo?.hall?._id || showtimeInfo?.hall;
    return Boolean(showtimeId && hallId);
  }, [showtimeId, showtimeInfo]);

  const generateSeats = async () => {
    try {
      const hallId = showtimeInfo?.hall?._id || showtimeInfo?.hall;
      if (!showtimeId || !hallId) {
        Alert.alert('Error', 'Missing showtime or hall information');
        return;
      }
      setWorking(true);
      const res = await API.post('/seats/generate', { showtimeId, hallId });
      if (res.data?.success) {
        Alert.alert('Success', res.data?.message || 'Seats generated');
        await fetchAll();
      } else {
        Alert.alert('Error', res.data?.message || 'Failed to generate seats');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to generate seats');
    } finally {
      setWorking(false);
    }
  };

  const handleSeatPress = (seat) => {
    Alert.alert(
      'Seat Status',
      `Manage status for ${seat.seatCode || seat.seatNumber}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: seat.status === 'available' ? 'Mark Booked' : 'Mark Available', 
          onPress: async () => {
            try {
              setWorking(true);
              const res = await API.put(`/seats/${seat._id}/status`, { 
                status: seat.status === 'available' ? 'booked' : 'available' 
              });
              if (res.data?.success) {
                await fetchAll();
              } else {
                Alert.alert('Error', res.data?.message || 'Failed to update seat status');
              }
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to update seat status');
            } finally {
              setWorking(false);
            }
          }
        }
      ]
    );
  };

  const handleRowPress = (rowLabel) => {
    setEditingRow(rowLabel);
    setEditingPrice('');
    setRowPriceModalVisible(true);
  };

  const updateRowPrice = async () => {
    if (!editingRow || !editingPrice) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }
    const price = Number(editingPrice);
    if (isNaN(price) || price < 0) {
      Alert.alert('Error', 'Price must be a valid positive number');
      return;
    }
    try {
      setWorking(true);
      const res = await API.put(`/seats/showtime/${showtimeId}/row-price`, {
        row: editingRow,
        price,
      });
      if (res.data?.success) {
        Alert.alert('Success', res.data?.message || 'Price updated');
        setRowPriceModalVisible(false);
        await fetchAll();
      } else {
        Alert.alert('Error', res.data?.message || 'Failed to update row price');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update row price');
    } finally {
      setWorking(false);
    }
  };

  const deleteAllSeats = async () => {
    Alert.alert('Delete All Seats', 'Are you sure you want to delete all seats for this showtime?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            setWorking(true);
            const res = await API.delete(`/seats/showtime/${showtimeId}`);
            if (res.data?.success) {
              Alert.alert('Success', res.data?.message || 'Seats deleted');
              await fetchAll();
            } else {
              Alert.alert('Error', res.data?.message || 'Failed to delete seats');
            }
          } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to delete seats');
          } finally {
            setWorking(false);
          }
        },
      },
    ]);
  };

  const resetAllSeats = async () => {
    Alert.alert('Reset Seats', 'This will reset all seats to available. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          try {
            setWorking(true);
            const res = await API.put(`/seats/showtime/${showtimeId}/reset`);
            if (res.data?.success) {
              Alert.alert('Success', res.data?.message || 'Seats reset');
              await fetchAll();
            } else {
              Alert.alert('Error', res.data?.message || 'Failed to reset seats');
            }
          } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to reset seats');
          } finally {
            setWorking(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading Seat Management...</Text>
      </View>
    );
  }

  const hasSeats = Array.isArray(seats) && seats.length > 0;
  const showtimeTime = showtimeInfo?.startTime || '';
  const hallLabel = hallName || showtimeInfo?.hall?.name || 'Hall';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Seat Management</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoHall} numberOfLines={1}>
              {hallLabel}
            </Text>
            <Text style={styles.infoTime} numberOfLines={1}>
              {showtimeTime}
            </Text>
          </View>
          <View style={styles.infoDivider} />

          <TouchableOpacity
            activeOpacity={0.9}
            disabled={!canGenerate || working}
            onPress={generateSeats}
            style={[
              styles.primaryBtn,
              { opacity: !canGenerate || working ? 0.6 : 1 },
            ]}
          >
            <Ionicons name="sparkles-outline" size={18} color="#fff" />
            <Text style={styles.primaryBtnText}>GENERATE SEATS</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Seat Statistics</Text>
          <View style={styles.statsGrid}>
            <StatBox label="Total" value={total} color={COLORS.text} />
            <StatBox label="Available" value={available} color={COLORS.available} />
            <StatBox label="Booked" value={booked} color={COLORS.booked} />
            <StatBox label="Occupancy" value={`${occupancyPct}%`} color={occupancyPct > 70 ? COLORS.booked : COLORS.available} />
          </View>
        </View>

        {!hasSeats ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="grid-outline" size={56} color={COLORS.disabled} />
            <Text style={styles.emptyTitle}>No seats for this showtime</Text>
            <Text style={styles.emptySub}>Tap “Generate Seats” to create the seat layout.</Text>
          </View>
        ) : (
          <View style={styles.gridCard}>
            <SeatGrid 
              seats={seats} 
              onSeatPress={handleSeatPress} 
              onRowPress={handleRowPress}
              selectedSeats={[]} 
              isAdmin={true} 
            />
          </View>
        )}

        <TouchableOpacity
          activeOpacity={0.9}
          disabled={!hasSeats || working}
          onPress={resetAllSeats}
          style={[styles.resetBtn, { opacity: !hasSeats || working ? 0.6 : 1 }]}
        >
          <Ionicons name="refresh-outline" size={18} color="#fff" />
          <Text style={styles.resetBtnText}>RESET ALL SEATS</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.9}
          disabled={!hasSeats || working}
          onPress={deleteAllSeats}
          style={[
            styles.resetBtn, 
            { 
              marginTop: 10, 
              backgroundColor: 'transparent', 
              borderWidth: 1, 
              borderColor: COLORS.booked, 
              opacity: !hasSeats || working ? 0.6 : 1 
            }
          ]}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.booked} />
          <Text style={[styles.resetBtnText, { color: COLORS.booked }]}>DELETE ALL SEATS</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={rowPriceModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setRowPriceModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Price for Row {editingRow}</Text>
            <TextInput
              style={styles.priceInput}
              keyboardType="numeric"
              placeholder="Enter new price (e.g. 30)"
              placeholderTextColor={COLORS.muted}
              value={editingPrice}
              onChangeText={setEditingPrice}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: COLORS.disabled }]}
                onPress={() => setRowPriceModalVisible(false)}
              >
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: COLORS.primary }]}
                onPress={updateRowPrice}
              >
                <Text style={styles.modalBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatBox({ label, value, color }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 16,
    fontFamily: 'CinzelRegular',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.card,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  infoHall: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
    flex: 1,
  },
  infoTime: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 12,
    letterSpacing: 1,
  },
  infoDivider: {
    height: 2,
    backgroundColor: COLORS.primary,
    width: '100%',
    borderRadius: 2,
    marginTop: 12,
  },
  primaryBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtnText: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 13,
    letterSpacing: 2,
  },
  statsCard: {
    marginTop: 14,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  statsTitle: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
    letterSpacing: 2,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  statBox: {
    width: '48%',
    backgroundColor: 'rgba(26, 26, 46, 0.8)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
  },
  statLabel: {
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 11,
  },
  statValue: {
    marginTop: 8,
    fontFamily: 'CinzelBold',
    fontSize: 18,
    letterSpacing: 1,
  },
  gridCard: {
    marginTop: 14,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 16,
    paddingHorizontal: 10,
  },
  resetBtn: {
    marginTop: 16,
    backgroundColor: COLORS.booked,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  resetBtnText: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 13,
    letterSpacing: 2,
  },
  emptyContainer: {
    marginTop: 30,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    marginTop: 14,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 16,
    textAlign: 'center',
  },
  emptySub: {
    marginTop: 8,
    color: COLORS.muted,
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  modalTitle: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  priceInput: {
    backgroundColor: 'rgba(26, 26, 46, 0.8)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalBtnText: {
    color: COLORS.text,
    fontFamily: 'CinzelBold',
    fontSize: 14,
  },
});

