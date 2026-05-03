import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';

function formatDateShort(dateValue) {
  try {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

export default function AdminSeatManagementScreen({ navigation }) {
  const [halls, setHalls] = useState([]);
  const [showtimesByHall, setShowtimesByHall] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHallsAndShowtimes = async () => {
    try {
      const hallsRes = await API.get('/halls');
      const hallData = hallsRes.data?.success ? hallsRes.data.data : [];
      setHalls(Array.isArray(hallData) ? hallData : []);

      const pairs = await Promise.all(
        (Array.isArray(hallData) ? hallData : []).map(async (hall) => {
          try {
            const stRes = await API.get(`/showtimes/hall/${hall._id}`);
            const list = stRes.data?.success ? stRes.data.data : [];
            return [hall._id, list];
          } catch {
            return [hall._id, []];
          }
        })
      );

      const map = {};
      for (const [hallId, list] of pairs) map[hallId] = list;
      setShowtimesByHall(map);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load halls');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchHallsAndShowtimes();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchHallsAndShowtimes();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#4ade80" />
        <Text style={styles.loadingText}>Loading Showtimes...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a1a" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>SEAT MANAGEMENT</Text>
          <Text style={styles.headerSubtitle}>Select a showtime to configure seats</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#4ade80"
          />
        }
      >
        {halls.map((hall) => {
          const showtimes = showtimesByHall[hall._id] || [];
          if (showtimes.length === 0) return null;

          return (
            <View key={hall._id} style={styles.hallSection}>
              <View style={styles.hallHeader}>
                <Ionicons name="business-outline" size={18} color="#4ade80" />
                <Text style={styles.hallName}>{String(hall.name || '').toUpperCase()}</Text>
              </View>

              <View style={styles.showtimeList}>
                {showtimes.map((st) => {
                  const movieTitle = st.movie?.title || 'Movie';
                  const date = formatDateShort(st.date);
                  
                  return (
                    <TouchableOpacity
                      key={st._id}
                      style={styles.showtimeCard}
                      activeOpacity={0.8}
                      onPress={() => navigation.navigate('SeatManagement', {
                        showtimeId: st._id,
                        hallName: hall.name,
                      })}
                    >
                      <View style={styles.showtimeInfo}>
                        <Text style={styles.movieTitle} numberOfLines={1}>{movieTitle}</Text>
                        <Text style={styles.timeText}>{date ? `${date} • ${st.startTime} - ${st.endTime}` : `${st.startTime} - ${st.endTime}`}</Text>
                      </View>
                      <View style={styles.actionBtn}>
                        <Ionicons name="grid" size={16} color="#000" />
                        <Text style={styles.actionBtnText}>Manage</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}

        {halls.every((h) => (showtimesByHall[h._id] || []).length === 0) && (
          <View style={styles.emptyContainer}>
             <Ionicons name="film-outline" size={56} color="#3a3a4e" />
             <Text style={styles.emptyText}>No Showtimes Available</Text>
             <Text style={styles.emptySub}>Add showtimes first before managing seats.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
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
    paddingTop: 16,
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
  scrollContent: {
    padding: 20,
    paddingBottom: 80,
  },
  hallSection: {
    marginBottom: 24,
  },
  hallHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  hallName: {
    color: '#4ade80',
    fontSize: 14,
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  showtimeList: {
    gap: 12,
  },
  showtimeCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a3e',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  showtimeInfo: {
    flex: 1,
    paddingRight: 12,
  },
  movieTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  timeText: {
    color: '#a0a0a0',
    fontSize: 12,
    fontFamily: 'CinzelRegular',
  },
  actionBtn: {
    backgroundColor: '#4ade80',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtnText: {
    color: '#000',
    fontSize: 11,
    fontFamily: 'CinzelBold',
  },
  emptyContainer: {
    marginTop: 60,
    alignItems: 'center',
  },
  emptyText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'CinzelBold',
    marginTop: 16,
  },
  emptySub: {
    color: '#a0a0a0',
    fontSize: 12,
    fontFamily: 'CinzelRegular',
    marginTop: 8,
  }
});
