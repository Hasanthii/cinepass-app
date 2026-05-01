import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function FeedbackSuccessScreen({ navigation, route }) {
  const { rating, feedbackType } = route.params || { rating: 5, feedbackType: 'general' };
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  }, []);

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name="star"
          size={20}
          color={i <= rating ? '#e50914' : '#333'}
        />
      );
    }
    return <View style={styles.starsRow}>{stars}</View>;
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Ionicons name="checkmark-circle" size={80} color="#4CAF50" />
        </Animated.View>

        <Text style={styles.title}>Thank You!</Text>
        <Text style={styles.subtitle}>Your feedback has been submitted</Text>
        <Text style={styles.desc}>We'll review it and publish shortly</Text>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Rating</Text>
            {renderStars()}
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Type</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{feedbackType}</Text>
            </View>
          </View>
          <View style={[styles.summaryRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Text style={styles.summaryLabel}>Status</Text>
            <View style={[styles.badge, { backgroundColor: '#FFC107' }]}>
              <Text style={[styles.badgeText, { color: '#000' }]}>Pending Review</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.bottomButtons}>
        <TouchableOpacity 
          style={styles.outlineBtn}
          onPress={() => navigation.replace('MyFeedback')}
        >
          <Text style={styles.outlineBtnText}>VIEW MY FEEDBACK</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.primaryBtn}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.primaryBtnText}>BACK TO HOME</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontFamily: 'CinzelBold',
    fontSize: 28,
    color: '#fff',
    marginTop: 20,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'CinzelRegular',
    fontSize: 16,
    color: '#a0a0a0',
    textAlign: 'center',
    marginBottom: 4,
  },
  desc: {
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    color: '#a0a0a0',
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    marginTop: 40,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  summaryLabel: {
    fontFamily: 'CinzelRegular',
    fontSize: 14,
    color: '#a0a0a0',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontFamily: 'CinzelBold',
    fontSize: 12,
    color: '#fff',
    textTransform: 'uppercase',
  },
  bottomButtons: {
    paddingBottom: 20,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  outlineBtnText: {
    fontFamily: 'CinzelBold',
    fontSize: 14,
    color: '#fff',
    letterSpacing: 1,
  },
  primaryBtn: {
    backgroundColor: '#e50914',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'CinzelBold',
    fontSize: 14,
    color: '#fff',
    letterSpacing: 1,
  }
});
