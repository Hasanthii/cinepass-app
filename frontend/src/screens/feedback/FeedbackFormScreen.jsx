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
import API from '../../services/api';

const FEEDBACK_TYPES = [
  { id: 'general', label: 'General' },
  { id: 'movie', label: 'Movie' },
  { id: 'hall', label: 'Hall' },
  { id: 'booking', label: 'Booking' },
  { id: 'app', label: 'App' }
];

export default function FeedbackFormScreen({ navigation, route }) {
  const { existingFeedback } = route.params || {};

  const [rating, setRating] = useState(0);
  const [feedbackType, setFeedbackType] = useState('general');
  const [review, setReview] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existingFeedback) {
      setRating(existingFeedback.rating);
      setFeedbackType(existingFeedback.feedbackType);
      setReview(existingFeedback.review);
      setIsAnonymous(existingFeedback.isAnonymous);
    }
  }, []);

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
        movie: null,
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


  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{existingFeedback ? 'Edit Feedback' : 'Submit Feedback'}</Text>
          <Text style={styles.headerSubtitle}>Share your experience with us</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>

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

        <TouchableOpacity
          style={styles.bottomHistoryBtn}
          onPress={() => navigation.navigate('MyFeedback')}
        >
          <Text style={styles.bottomHistoryBtnText}>MY FEEDBACKS</Text>
        </TouchableOpacity>
      </ScrollView>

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
  bottomHistoryBtn: {
    marginTop: 16,
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  bottomHistoryBtnText: {
    fontFamily: 'CinzelBold',
    fontSize: 14,
    color: '#a0a0a0',
    letterSpacing: 2,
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

});
