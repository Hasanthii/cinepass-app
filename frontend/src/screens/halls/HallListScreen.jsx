import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../../services/api';

const TYPE_COLORS = {
  IMAX: '#e50914',
  Premium: '#f4c542',
  Standard: '#6b7280',
};

function normalizeList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean).map(v => String(v).trim()).filter(Boolean);
  return String(value)
    .split(',')
    .map(v => v.trim())
    .filter(Boolean);
}

function getOccupancy(capacity, availableSeats) {
  const cap = Number(capacity) || 0;
  const avail = Number(availableSeats);
  if (!cap || Number.isNaN(avail)) return { pct: 0, color: '#22c55e', booked: 0 };
  const booked = Math.max(0, cap - avail);
  const pct = Math.min(100, Math.max(0, (booked / cap) * 100));
  const color = pct < 50 ? '#22c55e' : pct <= 80 ? '#f4c542' : '#ef4444';
  return { pct, color, booked };
}

function formatDateShort(dateValue) {
  try {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

export default function HallListScreen({ navigation, route }) {
  const movieId = route?.params?.movieId;
  const [halls, setHalls] = useState([]);
  const [showtimesByHall, setShowtimesByHall] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedHallId, setSelectedHallId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const checkRole = async () => {
    try {
      const userDataStr = await AsyncStorage.getItem('userData');
      if (userDataStr) {
        const userData = JSON.parse(userDataStr);
        const role = userData?.role?.toString().toLowerCase().trim();
        setIsAdmin(role === 'admin' || userData?.isAdmin === true);
      }
    } catch (err) {
      console.log('Error reading role', err);
    }
  };

  const fetchHallsAndShowtimes = async () => {
    try {
      // If we came from a MovieDetail, only show halls that have showtimes for that movie
      // and only include showtimes with availableSeats > 0.
      if (movieId) {
        const stRes = await API.get(`/showtimes/movie/${movieId}`);
        const all = stRes.data?.success ? stRes.data.data : [];
        const showtimes = (Array.isArray(all) ? all : []).filter(st => (Number(st.availableSeats) || 0) > 0);

        const hallsMap = new Map();
        const byHall = {};
        for (const st of showtimes) {
          const hall = st.hall;
          if (hall && hall._id) {
            hallsMap.set(hall._id, hall);
            if (!byHall[hall._id]) byHall[hall._id] = [];
            byHall[hall._id].push(st);
          }
        }

        const hallList = Array.from(hallsMap.values());
        setHalls(hallList);
        setShowtimesByHall(byHall);
      } else {
        const hallsRes = await API.get('/halls');
        const hallData = hallsRes.data?.success ? hallsRes.data.data : [];
        setHalls(Array.isArray(hallData) ? hallData : []);

        const pairs = await Promise.all(
          (Array.isArray(hallData) ? hallData : []).map(async (hall) => {
            try {
              const stRes = await API.get(`/showtimes/hall/${hall._id}`);
              const list = stRes.data?.success ? stRes.data.data : [];
              // keep only showtimes with seats available
              const filtered = (Array.isArray(list) ? list : []).filter(st => (Number(st.availableSeats) || 0) > 0);
              return [hall._id, filtered];
            } catch {
              return [hall._id, []];
            }
          })
        );

        const map = {};
        for (const [hallId, list] of pairs) map[hallId] = list;
        setShowtimesByHall(map);
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load halls');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      checkRole();
      fetchHallsAndShowtimes();
    }, [])
  );

  useEffect(() => {
    if (!selectedHallId && halls.length > 0) setSelectedHallId(halls[0]._id);
  }, [halls, selectedHallId]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchHallsAndShowtimes();
  };

  const confirmDeleteHall = (hall) => {
    Alert.alert(
      'Delete Hall',
      `Are you sure you want to delete "${hall.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await API.delete(`/halls/${hall._id}`);
              Alert.alert('Success', 'Hall deleted successfully');
              fetchHallsAndShowtimes();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to delete hall');
            }
          },
        },
      ]
    );
  };

  const confirmDeleteShowtime = (showtime) => {
    const movieTitle = showtime.movie?.title || 'Movie';
    const date = formatDateShort(showtime.date);
    Alert.alert(
      'Delete Showtime',
      `Delete this showtime?\n\n${movieTitle}\n${date} • ${showtime.startTime} - ${showtime.endTime}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await API.delete(`/showtimes/${showtime._id}`);
              Alert.alert('Success', 'Showtime deleted successfully');
              fetchHallsAndShowtimes();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to delete showtime');
            }
          },
        },
      ]
    );
  };

  const selectedHall = useMemo(
    () => halls.find(h => h._id === selectedHallId) || null,
    [halls, selectedHallId]
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#e50914" />
        <Text style={styles.loadingText}>Loading Halls...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a1a" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>HALL{"\n"}MANAGEMENT</Text>
          <Text style={styles.headerSubtitle}>{halls.length} halls</Text>
        </View>

        {isAdmin ? (
          <TouchableOpacity
            style={styles.addHallBtn}
            onPress={() => navigation.navigate('AddHall')}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addHallBtnText}>Add{"\n"}Hall</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {halls.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="business-outline" size={60} color="#3a3a4e" />
          <Text style={styles.emptyText}>
            {movieId ? 'No available halls for this movie' : 'No halls yet'}
          </Text>
          {isAdmin && (
            <TouchableOpacity
              style={styles.addFirstBtn}
              onPress={() => navigation.navigate('AddHall')}
            >
              <Text style={styles.addFirstBtnText}>Add First Hall</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#e50914"
              />
            }
          >
            <Text style={styles.sectionTitle}>AVAILABLE HALLS</Text>

            {halls.map((hall) => {
              const isSelected = hall._id === selectedHallId;
              const typeColor = TYPE_COLORS[hall.type] || '#6b7280';
              const occupancy = getOccupancy(hall.capacity, hall.availableSeats);
              const showtimes = showtimesByHall[hall._id] || [];
              const features = normalizeList(hall.features);
              const amenities = normalizeList(hall.amenities);

              return (
                <TouchableOpacity
                  key={hall._id}
                  style={[
                    styles.hallCard,
                    isSelected && styles.hallCardSelected,
                  ]}
                  activeOpacity={0.9}
                  onPress={() => setSelectedHallId(hall._id)}
                >
                  {isAdmin && (
                    <View style={styles.cardActions}>
                      <TouchableOpacity
                        onPress={() => navigation.navigate('EditHall', { hallId: hall._id })}
                        style={styles.cardActionBtn}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="create-outline" size={16} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => confirmDeleteHall(hall)}
                        style={[styles.cardActionBtn, styles.cardActionBtnDanger]}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="trash-outline" size={16} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={styles.hallTopRow}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.hallTitleRow}>
                        <View style={styles.hallIconWrap}>
                          <Ionicons name="business-outline" size={16} color="#e50914" />
                        </View>
                        <Text style={styles.hallName} numberOfLines={1}>
                          {String(hall.name || '').toUpperCase()}
                        </Text>
                        <View style={[styles.typeBadge, { borderColor: typeColor }]}>
                          <Text style={[styles.typeBadgeText, { color: typeColor }]}>
                            {hall.type}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.hallMeta}>
                        Capacity: {hall.capacity}  •  Available: {hall.availableSeats ?? hall.capacity}
                      </Text>
                    </View>

                    <View style={styles.priceBox}>
                      <Text style={styles.priceLabel}>PER SEAT</Text>
                      <Text style={styles.priceText}>${hall.pricePerSeat}</Text>
                    </View>
                  </View>

                  <View style={styles.progressRow}>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${occupancy.pct}%`, backgroundColor: occupancy.color },
                        ]}
                      />
                    </View>
                    <Text style={styles.progressText}>
                      {occupancy.booked} booked ({Math.round(occupancy.pct)}%)
                    </Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="videocam-outline" size={14} color="#a0a0a0" />
                    <Text style={styles.infoText}>
                      {hall.projection ? hall.projection : 'Projection: N/A'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="volume-high-outline" size={14} color="#a0a0a0" />
                    <Text style={styles.infoText}>
                      {hall.sound ? hall.sound : 'Sound: N/A'}
                    </Text>
                  </View>

                  {(features.length > 0 || amenities.length > 0) && (
                    <View style={styles.pillsWrap}>
                      {features.map((f, idx) => (
                        <View key={`f-${idx}`} style={styles.pill}>
                          <Text style={styles.pillText}>{f}</Text>
                        </View>
                      ))}
                      {amenities.map((a, idx) => (
                        <View key={`a-${idx}`} style={[styles.pill, styles.pillMuted]}>
                          <Text style={styles.pillText}>{a}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={styles.showtimeHeaderRow}>
                    <Text style={styles.showtimeTitle}>SHOWTIME SLOTS</Text>
                  </View>

                  {showtimes.length === 0 ? (
                    <Text style={styles.emptySmallText}>
                      {movieId ? 'No available showtimes for this movie' : 'No showtimes for this hall yet'}
                    </Text>
                  ) : (
                    <View style={styles.showtimeGrid}>
                      {showtimes.slice(0, 4).map((st) => {
                        const movieTitle = st.movie?.title || 'Movie';
                        const date = formatDateShort(st.date);
                        return (
                          <TouchableOpacity
                            key={st._id}
                            style={styles.showtimeBtn}
                            onPress={() => {
                              navigation.navigate('SeatSelection', {
                                showtimeId: st._id,
                                hallName: hall.name,
                                showtime: st.startTime,
                                pricePerSeat: hall.pricePerSeat,
                              });
                            }}
                            activeOpacity={0.85}
                          >
                            {isAdmin && (
                              <TouchableOpacity
                                style={styles.showtimeDeleteIcon}
                                onPress={() => confirmDeleteShowtime(st)}
                                activeOpacity={0.85}
                              >
                                <Ionicons name="trash-outline" size={14} color="#fff" />
                              </TouchableOpacity>
                            )}
                            <Text style={styles.showtimeBtnTime} numberOfLines={1}>
                              {st.startTime}
                            </Text>
                            <Text style={styles.showtimeBtnSub} numberOfLines={1}>
                              {movieTitle}
                            </Text>
                            <Text style={styles.showtimeBtnSub2} numberOfLines={1}>
                              {date ? `${date} • ${st.endTime}` : `${st.endTime}`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {isAdmin && (
            <View style={styles.bottomBar}>
              <TouchableOpacity
                style={styles.bottomBtn}
                onPress={() => navigation.navigate('AddShowtime', { hallId: selectedHall?._id })}
                activeOpacity={0.9}
              >
                <Ionicons name="time-outline" size={18} color="#fff" />
                <Text style={styles.bottomBtnText}>ADD SHOWTIME</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0a0a1a',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: '#a0a0a0',
    fontSize: 16,
    fontFamily: 'CinzelRegular',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
  },
  headerCenter: {
    flex: 1,
    paddingLeft: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
    lineHeight: 22,
  },
  headerSubtitle: {
    marginTop: 6,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 12,
  },
  addHallBtn: {
    backgroundColor: '#e50914',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addHallBtnText: {
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 1,
    textAlign: 'left',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
  },
  emptyText: {
    color: '#ffffff',
    fontSize: 18,
    fontFamily: 'CinzelBold',
    textAlign: 'center',
  },
  addFirstBtn: {
    backgroundColor: '#e50914',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addFirstBtnText: {
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    fontSize: 14,
    letterSpacing: 2,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 120,
  },
  sectionTitle: {
    fontSize: 12,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    paddingVertical: 12,
    letterSpacing: 3,
  },
  hallCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a3e',
    marginBottom: 16,
  },
  hallCardSelected: {
    borderColor: '#e50914',
  },
  cardActions: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
    zIndex: 2,
  },
  cardActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardActionBtnDanger: {
    backgroundColor: 'rgba(229, 9, 20, 0.7)',
  },
  hallTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  hallTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  hallIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: 'rgba(229, 9, 20, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hallName: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: 'CinzelBold',
    flex: 1,
  },
  typeBadge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  typeBadgeText: {
    fontSize: 10,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  hallMeta: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 12,
  },
  priceBox: {
    alignItems: 'flex-end',
    minWidth: 78,
  },
  priceLabel: {
    color: '#a0a0a0',
    fontFamily: 'CinzelBold',
    fontSize: 9,
    letterSpacing: 1,
  },
  priceText: {
    color: '#e50914',
    fontFamily: 'CinzelBold',
    fontSize: 18,
    letterSpacing: 1,
    marginTop: 2,
  },
  progressRow: {
    marginTop: 14,
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    borderRadius: 999,
  },
  progressText: {
    marginTop: 8,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 11,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  infoText: {
    color: '#cccccc',
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    flex: 1,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(229, 9, 20, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.35)',
  },
  pillMuted: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillText: {
    color: '#ffffff',
    fontFamily: 'CinzelRegular',
    fontSize: 10,
  },
  showtimeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  showtimeTitle: {
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    fontSize: 11,
    letterSpacing: 2,
  },
  emptySmallText: {
    marginTop: 10,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 12,
  },
  showtimeGrid: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  showtimeBtn: {
    width: '48%',
    backgroundColor: 'rgba(26, 26, 46, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 12,
  },
  showtimeDeleteIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: 'rgba(229, 9, 20, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    zIndex: 2,
  },
  showtimeBtnTime: {
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    fontSize: 12,
    letterSpacing: 1,
    flex: 1,
  },
  manageSeatsBtn: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#e50914',
    justifyContent: 'center',
    alignItems: 'center',
  },
  showtimeBtnSub: {
    marginTop: 6,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 10,
  },
  showtimeBtnSub2: {
    marginTop: 4,
    color: '#999999',
    fontFamily: 'CinzelRegular',
    fontSize: 9,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    backgroundColor: 'rgba(10,10,26,0.92)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  bottomBtn: {
    backgroundColor: '#e50914',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  bottomBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 3,
  },
});
