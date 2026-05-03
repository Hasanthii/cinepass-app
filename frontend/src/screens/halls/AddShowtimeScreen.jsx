import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StatusBar,
  Modal,
  FlatList,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../services/api';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_REGEX = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const TIME_12H_REGEX = /^(0?[1-9]|1[0-2])(?::([0-5]\d))?\s*([AP]M)$/i;

function normalizeTimeInput(value) {
  const input = String(value || '').trim();
  const as24 = input.match(TIME_24H_REGEX);
  if (as24) return `${as24[1].padStart(2, '0')}:${as24[2]}`;
  const as12 = input.match(TIME_12H_REGEX);
  if (!as12) return null;
  const rawHour = Number(as12[1]);
  const minute = Number(as12[2] || 0);
  const period = as12[3].toUpperCase();
  const hour = period === 'AM' ? (rawHour === 12 ? 0 : rawHour) : (rawHour === 12 ? 12 : rawHour + 12);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function SelectModal({ visible, title, items, getLabel, onSelect, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={items}
            keyExtractor={(item) => item._id}
            ItemSeparatorComponent={() => <View style={styles.modalDivider} />}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.modalItem}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
              >
                <Text style={styles.modalItemText}>{getLabel(item)}</Text>
                <Ionicons name="chevron-forward" size={18} color="#a0a0a0" />
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

export default function AddShowtimeScreen({ route, navigation }) {
  const prefillHallId = route.params?.hallId;

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [movies, setMovies] = useState([]);
  const [halls, setHalls] = useState([]);

  const [movieModal, setMovieModal] = useState(false);
  const [hallModal, setHallModal] = useState(false);

  const [form, setForm] = useState({
    movie: '',
    hall: prefillHallId || '',
    date: '',
    startTime: '',
    endTime: '',
    price: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  });

  const selectedMovie = useMemo(
    () => movies.find(m => m._id === form.movie) || null,
    [movies, form.movie]
  );
  const selectedHall = useMemo(
    () => halls.find(h => h._id === form.hall) || null,
    [halls, form.hall]
  );

  useEffect(() => {
    fetchLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchLists = async () => {
    try {
      const [moviesRes, hallsRes] = await Promise.all([
        API.get('/movies'),
        API.get('/halls'),
      ]);

      const movieData = moviesRes.data?.success ? moviesRes.data.data : [];
      const hallData = hallsRes.data?.success ? hallsRes.data.data : [];

      setMovies(Array.isArray(movieData) ? movieData : []);
      setHalls(Array.isArray(hallData) ? hallData : []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load form data');
    } finally {
      setFetching(false);
    }
  };

  const updateForm = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.movie || !form.hall || !form.date || !form.startTime || !form.endTime || !form.price) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    if (!DATE_REGEX.test(form.date.trim())) {
      Alert.alert('Error', 'Date must be in YYYY-MM-DD format');
      return;
    }

    const normalizedStart = normalizeTimeInput(form.startTime);
    const normalizedEnd = normalizeTimeInput(form.endTime);
    if (!normalizedStart || !normalizedEnd) {
      Alert.alert('Error', 'Use time format HH:mm or h:mm AM/PM');
      return;
    }

    if (normalizedEnd <= normalizedStart) {
      Alert.alert('Error', 'End time must be later than start time');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        movie: form.movie,
        hall: form.hall,
        date: form.date.trim(),
        startTime: normalizedStart,
        endTime: normalizedEnd,
        price: parseFloat(form.price),
        timezone: form.timezone || 'UTC',
      };

      const response = await API.post('/showtimes', payload);
      if (response.data.success) {
        Alert.alert(
          'Success',
          'Showtime added successfully!',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to add showtime');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#e50914" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Showtime</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.label}>Movie *</Text>
        {movies.length === 0 ? (
          <Text style={styles.emptySmallText}>No movies available. Add a movie first.</Text>
        ) : (
          <TouchableOpacity style={styles.selectInput} onPress={() => setMovieModal(true)}>
            <Text style={[styles.selectText, !selectedMovie && styles.selectPlaceholder]}>
              {selectedMovie ? selectedMovie.title : 'Select a movie'}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#a0a0a0" />
          </TouchableOpacity>
        )}

        <Text style={styles.label}>Hall *</Text>
        {halls.length === 0 ? (
          <Text style={styles.emptySmallText}>No halls available. Add a hall first.</Text>
        ) : (
          <TouchableOpacity style={styles.selectInput} onPress={() => setHallModal(true)}>
            <Text style={[styles.selectText, !selectedHall && styles.selectPlaceholder]}>
              {selectedHall ? `${selectedHall.name} (${selectedHall.type})` : 'Select a hall'}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#a0a0a0" />
          </TouchableOpacity>
        )}

        <Text style={styles.label}>Date (YYYY-MM-DD) *</Text>
        <TextInput
          style={styles.input}
          placeholder="2026-04-29"
          placeholderTextColor="#a0a0a0"
          value={form.date}
          onChangeText={v => updateForm('date', v)}
        />

        <Text style={styles.label}>Start Time *</Text>
        <TextInput
          style={styles.input}
          placeholder="10:00 AM"
          placeholderTextColor="#a0a0a0"
          value={form.startTime}
          onChangeText={v => updateForm('startTime', v)}
        />

        <Text style={styles.label}>End Time *</Text>
        <TextInput
          style={styles.input}
          placeholder="12:30 PM"
          placeholderTextColor="#a0a0a0"
          value={form.endTime}
          onChangeText={v => updateForm('endTime', v)}
        />

        <Text style={styles.label}>Price *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 12.50"
          placeholderTextColor="#a0a0a0"
          value={form.price}
          onChangeText={v => updateForm('price', v)}
          keyboardType="numeric"
        />

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit}
          disabled={loading || movies.length === 0 || halls.length === 0}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>ADD SHOWTIME</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <SelectModal
        visible={movieModal}
        title="Select Movie"
        items={movies}
        getLabel={(m) => m.title}
        onSelect={(m) => updateForm('movie', m._id)}
        onClose={() => setMovieModal(false)}
      />
      <SelectModal
        visible={hallModal}
        title="Select Hall"
        items={halls}
        getLabel={(h) => `${h.name} (${h.type})`}
        onSelect={(h) => updateForm('hall', h._id)}
        onClose={() => setHallModal(false)}
      />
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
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
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    fontSize: 12,
    color: '#e50914',
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#2a2a3e',
    fontFamily: 'CinzelRegular',
  },
  selectInput: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#2a2a3e',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    color: '#ffffff',
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    flex: 1,
    marginRight: 10,
  },
  selectPlaceholder: {
    color: '#a0a0a0',
  },
  emptySmallText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 12,
  },
  submitBtn: {
    backgroundColor: '#e50914',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 32,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'CinzelBold',
    letterSpacing: 3,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: {
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    fontSize: 14,
    letterSpacing: 2,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#e50914',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  modalItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalItemText: {
    color: '#ffffff',
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    flex: 1,
    marginRight: 12,
  },
});
