import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../services/api';

export default function MovieListScreen({ navigation }) {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMovies();
  }, []);

  const fetchMovies = async () => {
    try {
      const response = await API.get('/movies');
      if (response.data.success) {
        setMovies(response.data.data);
      }
    } catch (err) {
      console.log('Error fetching movies:', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e50914" />
        <Text style={styles.loadingText}>Loading Movies...</Text>
      </View>
    );
  }

  const renderMovie = ({ item }) => (
    <TouchableOpacity
      style={styles.movieCard}
      onPress={() => navigation.navigate('MovieDetail', { movieId: item._id })}
    >
      <Image
        source={{
          uri: item.posterImage || 'https://via.placeholder.com/150x220/1a1a2e/e50914?text=No+Poster'
        }}
        style={styles.poster}
        resizeMode="cover"
      />
      <View style={styles.movieInfo}>
        <Text style={styles.movieTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.movieGenre}>{item.genre}</Text>
        <View style={styles.movieMeta}>
          <Ionicons name="time-outline" size={12} color="#a0a0a0" />
          <Text style={styles.metaText}>{item.duration} min</Text>
          <Text style={styles.rating}>{item.rating}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="film-outline" size={28} color="#e50914" />
          <Text style={styles.headerTitle}>CinePass</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddMovie')}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Now Showing Title */}
      <Text style={styles.sectionTitle}>Now Showing</Text>

      {/* Movie Grid */}
      {movies.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="film-outline" size={60} color="#3a3a4e" />
          <Text style={styles.emptyText}>No movies yet</Text>
          <Text style={styles.emptySubText}>Add your first movie!</Text>
        </View>
      ) : (
        <FlatList
          data={movies}
          renderItem={renderMovie}
          keyExtractor={item => item._id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 22,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
  addBtn: {
    backgroundColor: '#e50914',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    paddingHorizontal: 20,
    marginBottom: 16,
    letterSpacing: 2,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 20,
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  movieCard: {
    width: '48%',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  poster: {
    width: '100%',
    height: 200,
  },
  movieInfo: {
    padding: 10,
  },
  movieTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontFamily: 'CinzelBold',
    marginBottom: 4,
  },
  movieGenre: {
    color: '#a0a0a0',
    fontSize: 11,
    fontFamily: 'CinzelRegular',
    marginBottom: 6,
  },
  movieMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#a0a0a0',
    fontSize: 11,
    flex: 1,
  },
  rating: {
    color: '#e50914',
    fontSize: 11,
    fontFamily: 'CinzelBold',
    borderWidth: 1,
    borderColor: '#e50914',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    color: '#ffffff',
    fontSize: 18,
    fontFamily: 'CinzelBold',
  },
  emptySubText: {
    color: '#a0a0a0',
    fontSize: 14,
    fontFamily: 'CinzelRegular',
  },
});