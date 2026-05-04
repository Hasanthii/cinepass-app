import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../services/api';

export default function AdminMovieManagementScreen({ navigation }) {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  // ── Fetch movies every time screen comes into focus ──────────────────────
  useFocusEffect(
    useCallback(() => {
      fetchMovies();
    }, [])
  );

  const fetchMovies = async () => {
    try {
      setLoading(true);
      const res = await API.get('/movies/admin/all');
      if (res.data.success) {
        setMovies(res.data.data);
      }
    } catch (err) {
      console.log('Fetch movies error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Delete handler ────────────────────────────────────────────────────────
  const handleDelete = (movieId, movieTitle) => {
    Alert.alert(
      'Delete Movie',
      `Are you sure you want to delete "${movieTitle}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingId(movieId);
              await API.delete(`/movies/${movieId}`);
              setMovies(prev => prev.filter(m => m._id !== movieId));
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to delete movie');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  };

  // ── Movie card ────────────────────────────────────────────────────────────
  const renderMovie = ({ item }) => (
    <View style={styles.card}>
      <Image
        source={{
          uri: item.posterImage ||
            'https://via.placeholder.com/80x110/1a1a2e/e50914?text=No+Poster',
        }}
        style={styles.poster}
        resizeMode="cover"
      />

      <View style={styles.cardInfo}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
          {!item.isActive && (
            <View style={styles.inactiveBadge}>
              <Text style={styles.inactiveBadgeText}>Inactive</Text>
            </View>
          )}
        </View>
        <Text style={styles.cardMeta}>
          {item.genre}  •  {item.duration} min
        </Text>
        <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
        <View style={styles.cardFooter}>
          <Ionicons name="star" size={13} color="#facc15" />
          <Text style={styles.cardRating}>{item.imdbRating ?? '—'}</Text>
          {item.director ? (
            <Text style={styles.cardDirector} numberOfLines={1}>
              • {item.director}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate('EditMovie', { movieId: item._id })}
          activeOpacity={0.8}
        >
          <Ionicons name="create-outline" size={18} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => handleDelete(item._id, item.title)}
          activeOpacity={0.8}
          disabled={deletingId === item._id}
        >
          {deletingId === item._id ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="trash-outline" size={18} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Movie Management</Text>
          <Text style={styles.headerCount}>
            {loading ? '—' : `${movies.length} movie${movies.length !== 1 ? 's' : ''}`}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddMovie')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add Movie</Text>
        </TouchableOpacity>
      </View>

      {/* ── Content ────────────────────────────────────────────────────── */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#e50914" />
          <Text style={styles.loadingText}>Loading movies...</Text>
        </View>
      ) : movies.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="film-outline" size={64} color="#2a2a4e" />
          <Text style={styles.emptyTitle}>No Movies Yet</Text>
          <Text style={styles.emptySubtitle}>Tap "Add Movie" to get started</Text>
        </View>
      ) : (
        <FlatList
          data={movies}
          keyExtractor={item => item._id}
          renderItem={renderMovie}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          onRefresh={fetchMovies}
          refreshing={loading}
        />
      )}
    </View>
  );
}

const CARD_BG = '#12122a';
const BORDER  = 'rgba(255,255,255,0.07)';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },

  /* ── Header ──────────────────────────────────────────────────────────── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.07)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  headerCount: {
    fontSize: 12,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e50914',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
  },
  addBtnText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'CinzelBold',
    letterSpacing: 0.5,
  },

  /* ── List ─────────────────────────────────────────────────────────────── */
  list: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },

  /* ── Card ─────────────────────────────────────────────────────────────── */
  card: {
    flexDirection: 'row',
    backgroundColor: CARD_BG,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: 'hidden',
    padding: 12,
    gap: 12,
  },
  poster: {
    width: 72,
    height: 100,
    borderRadius: 10,
    backgroundColor: '#1a1a2e',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  cardTitle: {
    fontSize: 14,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    letterSpacing: 0.5,
  },
  inactiveBadge: {
    backgroundColor: '#e50914',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  inactiveBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontFamily: 'CinzelBold',
  },
  cardMeta: {
    fontSize: 11,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
  },
  cardDesc: {
    fontSize: 11,
    color: '#8a8aaa',
    fontFamily: 'CinzelRegular',
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  cardRating: {
    fontSize: 12,
    color: '#facc15',
    fontFamily: 'CinzelBold',
  },
  cardDirector: {
    fontSize: 11,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    flex: 1,
  },

  /* ── Action buttons ───────────────────────────────────────────────────── */
  actions: {
    justifyContent: 'center',
    gap: 8,
  },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#3b5bdb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#e50914',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* ── States ───────────────────────────────────────────────────────────── */
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 14,
  },
  emptyTitle: {
    color: '#fff',
    fontFamily: 'CinzelBold',
    fontSize: 18,
  },
  emptySubtitle: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 13,
  },
});
