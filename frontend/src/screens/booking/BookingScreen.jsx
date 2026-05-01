import { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import { AuthContext } from '../../navigation/AuthContext';
import { bookingAPI } from '../../services/api';
import { Ionicons } from '@expo/vector-icons';

export default function BookingScreen({ navigation }) {
  const { logout, user } = useContext(AuthContext);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [movieTitle, setMovieTitle] = useState('');
  const [theatreLocation, setTheatreLocation] = useState('');
  const [totalPrice, setTotalPrice] = useState('');
  const [showDate, setShowDate] = useState('');

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await bookingAPI.getAll();
      setBookings(response.data.data || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookings();
    setRefreshing(false);
  };

  const handleCreate = async () => {
    if (!movieTitle || !theatreLocation || !totalPrice) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    try {
      const bookingData = {
        movieTitle,
        theatreLocation,
        totalPrice: parseFloat(totalPrice),
        showDate: showDate || new Date().toISOString(),
        paymentStatus: 'pending',
        bookingStatus: 'active'
      };

      await bookingAPI.create(bookingData);
      setMovieTitle('');
      setTheatreLocation('');
      setTotalPrice('');
      setShowDate('');
      setShowForm(false);
      await fetchBookings();
      Alert.alert('Success', 'Booking created!');
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to create booking');
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setMovieTitle(item.movieTitle);
    setTheatreLocation(item.theatreLocation);
    setTotalPrice(item.totalPrice.toString());
    setShowDate(item.showDate || '');
    setShowForm(true);
  };

  const handleUpdate = async () => {
    try {
      const bookingData = {
        movieTitle,
        theatreLocation,
        totalPrice: parseFloat(totalPrice),
        showDate: showDate || new Date().toISOString(),
      };

      await bookingAPI.update(editingId, bookingData);
      setMovieTitle('');
      setTheatreLocation('');
      setTotalPrice('');
      setShowDate('');
      setEditingId(null);
      setShowForm(false);
      await fetchBookings();
      Alert.alert('Success', 'Booking updated!');
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update booking');
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Confirm', 'Delete this booking?', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            await bookingAPI.delete(id);
            await fetchBookings();
            Alert.alert('Success', 'Booking deleted!');
          } catch (error) {
            Alert.alert('Error', error.response?.data?.message || 'Failed to delete booking');
          }
        },
      },
    ]);
  };

  const handleLogout = async () => {
    await logout();
  };

  const renderBooking = ({ item }) => {
    const isPending = item.paymentStatus === 'pending';
    const isPaid = item.paymentStatus === 'completed';
    const isActive = item.bookingStatus === 'active';
    const canCancel = isPaid && isActive && !item.cancellationRequested;

    return (
      <View style={styles.bookingCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.movieTitle}>{item.movieTitle}</Text>
          <View
            style={[
              styles.statusBadge,
              item.paymentStatus === 'completed'
                ? styles.statusCompleted
                : item.paymentStatus === 'failed'
                ? styles.statusFailed
                : styles.statusPending,
            ]}
          >
            <Text style={styles.statusText}>{item.paymentStatus}</Text>
          </View>
        </View>

        <Text style={styles.detail}>📍 Theatre: {item.theatreLocation}</Text>
        <Text style={styles.detail}>💰 Price: ₹{item.totalPrice}</Text>
        {item.showDate && <Text style={styles.detail}>📅 Date: {new Date(item.showDate).toLocaleDateString()}</Text>}

        <View style={styles.actions}>
          {isPending && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.payBtn]}
              onPress={() => navigation.navigate('Payment', { booking: item })}
            >
              <Text style={styles.actionText}>Pay Now</Text>
            </TouchableOpacity>
          )}

          {!isPending && (
            <>
              <TouchableOpacity
                style={[styles.actionBtn, styles.editBtn]}
                onPress={() => handleEdit(item)}
              >
                <Text style={styles.actionText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={() => handleDelete(item._id)}
              >
                <Text style={styles.actionText}>Delete</Text>
              </TouchableOpacity>
            </>
          )}

          {canCancel && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.cancelBtn]}
              onPress={() => navigation.navigate('Cancellation', { booking: item })}
            >
              <Text style={styles.actionText}>Cancel</Text>
            </TouchableOpacity>
          )}

          {item.cancellationRequested && (
            <View style={[styles.actionBtn, styles.cancelledBtn]}>
              <Text style={styles.actionText}>Cancellation Pending</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appTitle}>🎬 CinePass</Text>
          <Text style={styles.greeting}>Welcome, {user?.name}!</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Form */}
      <View style={styles.formSection}>
        <Text style={styles.formTitle}>{editingId ? 'Edit Booking' : 'New Booking'}</Text>

        <Text style={styles.label}>Movie Title</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter movie title"
          placeholderTextColor={COLORS.textMuted}
          value={movieTitle}
          onChangeText={setMovieTitle}
        />

        <Text style={styles.label}>Theatre Location</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter theatre location"
          placeholderTextColor={COLORS.textMuted}
          value={theatreLocation}
          onChangeText={setTheatreLocation}
        />

        <Text style={styles.label}>Price (₹)</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter price"
          placeholderTextColor={COLORS.textMuted}
          keyboardType="decimal-pad"
          value={totalPrice}
          onChangeText={setTotalPrice}
        />

        <Text style={styles.label}>Show Date</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter show date (YYYY-MM-DD)"
          placeholderTextColor={COLORS.textMuted}
          value={showDate}
          onChangeText={setShowDate}
        />

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.submitBtn, styles.submitBtnPrimary]}
            onPress={editingId ? handleUpdate : handleCreate}
          >
            <Text style={styles.submitBtnText}>{editingId ? 'Update' : 'Create'}</Text>
          </TouchableOpacity>

          {editingId && (
            <TouchableOpacity
              style={[styles.submitBtn, styles.submitBtnSecondary]}
              onPress={() => {
                setEditingId(null);
                setMovieTitle('');
                setTheatreLocation('');
                setTotalPrice('');
                setShowDate('');
              }}
            >
              <Text style={styles.submitBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Bookings List */}
      <View style={styles.bookingsSection}>
        <Text style={styles.sectionTitle}>Your Bookings</Text>

        {bookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="ticket-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No bookings yet</Text>
            <Text style={styles.emptySubtext}>Create your first booking to get started!</Text>
          </View>
        ) : (
          <FlatList
            scrollEnabled={false}
            data={bookings}
            keyExtractor={(item) => item._id}
            renderItem={renderBooking}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: SPACING.lg, backgroundColor: COLORS.primary, paddingTop: SPACING.xl },
  appTitle: { fontSize: FONTS.xxl, fontWeight: 'bold', color: 'white', fontFamily: 'CinzelBold' },
  greeting: { fontSize: FONTS.sm, color: '#fff', marginTop: SPACING.sm, opacity: 0.9 },
  logoutBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, borderRadius: RADIUS.sm },
  logoutText: { color: 'white', fontWeight: 'bold', fontSize: FONTS.sm },
  formSection: { backgroundColor: COLORS.card, padding: SPACING.lg, margin: SPACING.lg, borderRadius: RADIUS.lg },
  formTitle: { fontSize: FONTS.lg, fontWeight: 'bold', marginBottom: SPACING.lg, color: COLORS.white },
  label: { fontSize: FONTS.sm, fontWeight: '600', marginBottom: SPACING.sm, color: COLORS.textLight },
  input: { borderWidth: 1, borderColor: COLORS.border, padding: SPACING.md, marginBottom: SPACING.lg, borderRadius: RADIUS.md, fontSize: FONTS.md, color: COLORS.white, backgroundColor: COLORS.input },
  buttonRow: { flexDirection: 'row', gap: SPACING.md },
  submitBtn: { flex: 1, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center' },
  submitBtnPrimary: { backgroundColor: COLORS.primary },
  submitBtnSecondary: { backgroundColor: COLORS.border },
  submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: FONTS.md },
  bookingsSection: { padding: SPACING.lg, paddingBottom: SPACING.xl },
  sectionTitle: { fontSize: FONTS.lg, fontWeight: 'bold', marginBottom: SPACING.lg, color: COLORS.white },
  emptyState: { alignItems: 'center', paddingVertical: SPACING.xl },
  emptyText: { fontSize: FONTS.md, color: COLORS.textMuted, fontWeight: '600', marginTop: SPACING.md },
  emptySubtext: { fontSize: FONTS.sm, color: COLORS.border, marginTop: SPACING.sm },
  bookingCard: { backgroundColor: COLORS.card, padding: SPACING.lg, marginBottom: SPACING.md, borderRadius: RADIUS.lg, borderLeftWidth: 5, borderLeftColor: COLORS.primary },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  movieTitle: { fontSize: FONTS.md, fontWeight: 'bold', color: COLORS.white, flex: 1 },
  statusBadge: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, borderRadius: 20 },
  statusCompleted: { backgroundColor: '#E8F5E9' },
  statusFailed: { backgroundColor: '#FFEBEE' },
  statusPending: { backgroundColor: '#FFF3E0' },
  statusText: { fontSize: FONTS.sm, fontWeight: '600', color: '#333' },
  detail: { fontSize: FONTS.sm, color: COLORS.textLight, marginBottom: SPACING.sm },
  actions: { flexDirection: 'row', marginTop: SPACING.lg, gap: SPACING.md, flexWrap: 'wrap' },
  actionBtn: { flex: 1, minWidth: 120, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center' },
  editBtn: { backgroundColor: '#4CAF50' },
  deleteBtn: { backgroundColor: '#f44336' },
  payBtn: { backgroundColor: '#2196F3' },
  cancelBtn: { backgroundColor: '#FF9800' },
  cancelledBtn: { backgroundColor: '#BDBDBD' },
  actionText: { color: 'white', fontWeight: 'bold', fontSize: FONTS.sm },
});
