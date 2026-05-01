import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const SeatSelectionScreen = ({ route, navigation }) => {
  // Params from MovieDetailScreen (assumed)
  const {
    movieTitle = 'Avengers: Endgame',
    hallName = 'Hall 1',
    showtime = '10:30 AM',
    showDate = new Date(),
    pricePerSeat = 12.50,
    showtimeId = 'mock_show_1',
    hallId = 'mock_hall_1',
    movieId = 'mock_movie_1'
  } = route.params || {};

  const [selectedSeats, setSelectedSeats] = useState([]);

  // Mock seat layout (8x8)
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const columns = [1, 2, 3, 4, 5, 6, 7, 8];

  const toggleSeat = (row, col) => {
    const seatCode = `${row}${col}`;
    const seatObj = { _id: `seat_${seatCode}`, code: seatCode };
    
    if (selectedSeats.find(s => s.code === seatCode)) {
      setSelectedSeats(selectedSeats.filter(s => s.code !== seatCode));
    } else {
      setSelectedSeats([...selectedSeats, seatObj]);
    }
  };

  const handleConfirm = () => {
    if (selectedSeats.length === 0) {
      alert('Please select at least one seat');
      return;
    }

    navigation.navigate('BookingConfirm', {
      movieTitle,
      hallName,
      showtime,
      showDate,
      selectedSeats,
      pricePerSeat,
      totalAmount: selectedSeats.length * pricePerSeat,
      showtimeId,
      hallId,
      movieId,
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>{movieTitle}</Text>
          <Text style={styles.headerSubtitle}>{hallName} • {showtime}</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Screen Indicator */}
        <View style={styles.screenContainer}>
          <View style={styles.screenCurve} />
          <Text style={styles.screenLabel}>SCREEN THIS WAY</Text>
        </View>

        {/* Seat Grid */}
        <View style={styles.grid}>
          {rows.map(row => (
            <View key={row} style={styles.row}>
              <Text style={styles.rowLabel}>{row}</Text>
              <View style={styles.seatsRow}>
                {columns.map(col => {
                  const isSelected = selectedSeats.find(s => s.code === `${row}${col}`);
                  const isGap = col === 3 || col === 7;
                  return (
                    <TouchableOpacity
                      key={`${row}${col}`}
                      style={[
                        styles.seat,
                        isSelected && styles.seatSelected,
                        isGap && { marginRight: 20 }
                      ]}
                      onPress={() => toggleSeat(row, col)}
                    >
                      <Ionicons 
                        name="tablet-landscape" 
                        size={20} 
                        color={isSelected ? 'white' : 'rgba(255,255,255,0.2)'} 
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendBox, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <Text style={styles.legendText}>Available</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendBox, { backgroundColor: '#e50914' }]} />
            <Text style={styles.legendText}>Selected</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendBox, { backgroundColor: '#333' }]} />
            <Text style={styles.legendText}>Booked</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.selectionInfo}>
          <Text style={styles.seatsCount}>{selectedSeats.length} Seats Selected</Text>
          <Text style={styles.totalPrice}>Total: ${selectedSeats.length * pricePerSeat}</Text>
        </View>
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <Text style={styles.confirmBtnText}>CONFIRM BOOKING</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  headerTitle: { color: 'white', fontSize: 18, fontFamily: 'CinzelBold', textAlign: 'center' },
  headerSubtitle: { color: '#a0a0a0', fontSize: 12, fontFamily: 'CinzelRegular', textAlign: 'center' },
  scrollContent: { paddingBottom: 40 },
  screenContainer: { alignItems: 'center', marginVertical: 30 },
  screenCurve: { width: width * 0.8, height: 5, backgroundColor: '#e50914', borderRadius: 5, shadowColor: '#e50914', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.5, shadowRadius: 10 },
  screenLabel: { color: '#333', fontSize: 10, fontFamily: 'CinzelBold', marginTop: 15 },
  grid: { alignItems: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  rowLabel: { color: '#333', width: 20, fontSize: 12, fontFamily: 'CinzelBold' },
  seatsRow: { flexDirection: 'row' },
  seat: { padding: 4, marginHorizontal: 2 },
  seatSelected: { backgroundColor: '#e50914', borderRadius: 4 },
  legend: { flexDirection: 'row', justifyContent: 'center', marginTop: 40 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 15 },
  legendBox: { width: 12, height: 12, borderRadius: 3, marginRight: 8 },
  legendText: { color: '#a0a0a0', fontSize: 10, fontFamily: 'CinzelRegular' },
  footer: { backgroundColor: '#1a1a2e', padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  selectionInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  seatsCount: { color: '#a0a0a0', fontFamily: 'CinzelRegular' },
  totalPrice: { color: 'white', fontFamily: 'CinzelBold', fontSize: 18 },
  confirmBtn: { backgroundColor: '#e50914', height: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  confirmBtnText: { color: 'white', fontSize: 16, fontFamily: 'CinzelBold' }
});

export default SeatSelectionScreen;
