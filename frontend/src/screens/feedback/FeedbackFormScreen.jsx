import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  Switch,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../../services/api';

const FEEDBACK_TYPES = [
  { id: 'general', label: 'General' },
  { id: 'movie', label: 'Movie' },
  { id: 'hall', label: 'Hall' },
  { id: 'booking', label: 'Booking' },
  { id: 'app', label: 'App' }
];

export default function FeedbackFormScreen({ navigation, route }) {
  const { movieId, existingFeedback } = route.params || {};

  const [movies, setMovies] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showMovieModal, setShowMovieModal] = useState(false);

  const [rating, setRating] = useState(0);
  const [feedbackType, setFeedbackType] = useState('general');
  const [review, setReview] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMovies();
    if (existingFeedback) {
      setRating(existingFeedback.rating);
      setFeedbackType(existingFeedback.feedbackType);
      setReview(existingFeedback.review);
      setIsAnonymous(existingFeedback.isAnonymous);
      if (existingFeedback.movie) {
        setSelectedMovie(existingFeedback.movie);
      }
    } else if (movieId) {
      // Pre-select movie if navigating from movie details
      fetchMovieById(movieId);
    }
  }, []);

  const fetchMovies = async () => {
    try {
      const res = await API.get('/movies');
      setMovies(res.data.movies || res.data);
    } catch (error) {
      console.log('Error fetching movies', error);
    }
  };

  const fetchMovieById = async (id) => {
    try {
      const res = await API.get(`/movies/${id}`);
      setSelectedMovie(res.data);
      setFeedbackType('movie');
    } catch (error) {
      console.log('Error fetching movie', error);
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Error', 'Please select a rating');
      return;
    }
    if (review.length < 10) {
      Alert.alert('Error', 'Please write at least 10 characters');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        movie: selectedMovie ? selectedMovie._id : null,
        feedbackType,
        rating,
        title: '',
        review,
        isAnonymous
      };

      if (existingFeedback) {
        await API.put(`/feedback/${existingFeedback._id}`, payload);
        Alert.alert('Success', 'Feedback updated successfully!');
        navigation.goBack();
      } else {
        await API.post('/feedback', payload);
        navigation.replace('FeedbackSuccess', { rating, feedbackType });
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleStarPress = (index) => {
    if (rating === index) {
      setRating(0);
    } else {
      setRating(index);
    }
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <TouchableOpacity key={i} onPress={() => handleStarPress(i)} style={styles.starBtn}>
          <Ionicons
            name={i <= rating ? 'star' : 'star-outline'}
            size={36}
            color={i <= rating ? '#e50914' : '#a0a0a0'}
          />
        </TouchableOpacity>
      );
    }
    return <View style={styles.starsRow}>{stars}</View>;
  };

  const MovieSelectModal = () => (
    <Modal visible={showMovieModal} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Movie</Text>
            <TouchableOpacity onPress={() => setShowMovieModal(false)}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.movieOption}
            onPress={() => {
              setSelectedMovie(null);
              setFeedbackType('general');
              setShowMovieModal(false);
            }}
          >
            <Text style={[styles.movieOptionText, !selectedMovie && { color: '#e50914' }]}>
              General Feedback (No Movie)
            </Text>
          </TouchableOpacity>
          <FlatList
            data={movies}
            keyExtractor={item => item._id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.movieOption}
                onPress={() => {
                  setSelectedMovie(item);
                  setFeedbackType('movie');
                  setShowMovieModal(false);
                }}
              >
                <Text style={[styles.movieOptionText, selectedMovie?._id === item._id && { color: '#e50914' }]}>
                  {item.title}
                </Text>
                <Text style={styles.movieOptionSub}>{item.genre}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>{existingFeedback ? 'Edit Feedback' : 'Submit Feedback'}</Text>
          <Text style={styles.headerSubtitle}>Share your experience with us</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Movie Selector */}
        <Text style={styles.label}>Movie (Optional)</Text>
        <TouchableOpacity style={styles.dropdownCard} onPress={() => setShowMovieModal(true)}>
          <Text style={styles.dropdownText}>
            {selectedMovie ? selectedMovie.title : 'General Feedback'}
          </Text>
          <Ionicons name="chevron-down" size={20} color="#a0a0a0" />
        </TouchableOpacity>

        {/* Rating */}
        <Text style={[styles.label, { marginTop: 20, marginBottom: 12 }]}>Your Rating</Text>
        {renderStars()}

        {/* Feedback Type */}
        <Text style={[styles.label, { marginTop: 20, marginBottom: 8 }]}>Feedback Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
          {FEEDBACK_TYPES.map(type => (
            <TouchableOpacity
              key={type.id}
              style={[styles.typeBtn, feedbackType === type.id && styles.typeBtnSelected]}
              onPress={() => setFeedbackType(type.id)}
            >
              <Text style={[styles.typeBtnText, feedbackType === type.id && styles.typeBtnTextSelected]}>
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Review Input */}
        <Text style={[styles.label, { marginTop: 20, marginBottom: 8 }]}>Your Feedback</Text>
        <TextInput
          style={styles.reviewInput}
          placeholder="Tell us about your experience..."
          placeholderTextColor="#a0a0a0"
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          value={review}
          onChangeText={setReview}
        />

        {/* Anonymous Toggle */}
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Post anonymously</Text>
          <Switch
            trackColor={{ false: '#3e3e3e', true: 'rgba(229,9,20,0.5)' }}
            thumbColor={isAnonymous ? '#e50914' : '#f4f3f4'}
            onValueChange={setIsAnonymous}
            value={isAnonymous}
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitBtn, rating === 0 && { opacity: 0.5 }]}
          onPress={handleSubmit}
          disabled={loading || rating === 0}
        >
          {loading ? (
            <ActivityIndicator color="#e50914" />
          ) : (
            <>
              <Ionicons name="send-outline" size={20} color="#fff" />
              <Text style={styles.submitBtnText}>{existingFeedback ? 'UPDATE FEEDBACK' : 'SUBMIT FEEDBACK'}</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      <MovieSelectModal />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#1a1a2e',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backBtn: {
    marginRight: 16,
  },
  headerTitle: {
    fontFamily: 'CinzelBold',
    fontSize: 20,
    color: '#fff',
  },
  headerSubtitle: {
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    color: '#a0a0a0',
    marginTop: 2,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    fontFamily: 'CinzelBold',
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
  },
  dropdownCard: {
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownText: {
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    color: '#fff',
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  starBtn: {
    padding: 4,
  },
  typeScroll: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  typeBtn: {
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
  },
  typeBtnSelected: {
    backgroundColor: '#e50914',
    borderColor: '#e50914',
  },
  typeBtnText: {
    fontFamily: 'CinzelRegular',
    fontSize: 13,
    color: '#a0a0a0',
  },
  typeBtnTextSelected: {
    color: '#fff',
  },
  reviewInput: {
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    minHeight: 140,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  toggleLabel: {
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    color: '#a0a0a0',
  },
  submitBtn: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  submitBtnText: {
    fontFamily: 'CinzelBold',
    fontSize: 15,
    color: '#fff',
    letterSpacing: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: 'CinzelBold',
    fontSize: 18,
    color: '#fff',
  },
  movieOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  movieOptionText: {
    fontFamily: 'CinzelRegular',
    fontSize: 15,
    color: '#fff',
    marginBottom: 4,
  },
  movieOptionSub: {
    fontFamily: 'CinzelRegular',
    fontSize: 12,
    color: '#a0a0a0',
  }
});
