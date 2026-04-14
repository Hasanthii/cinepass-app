import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const dot1Scale = useRef(new Animated.Value(1)).current;
  const dot2Scale = useRef(new Animated.Value(1)).current;
  const dot3Scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Logo animation
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Text animation
    Animated.delay(300, Animated.timing(textOpacity, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    })).start();

    setTimeout(() => {
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start();
    }, 300);

    // Subtitle animation
    setTimeout(() => {
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start();
    }, 1000);

    // Dot animations
    const animateDot = (dot, delay) => {
      setTimeout(() => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(dot, {
              toValue: 1.5,
              duration: 750,
              useNativeDriver: true,
            }),
            Animated.timing(dot, {
              toValue: 1,
              duration: 750,
              useNativeDriver: true,
            }),
          ])
        ).start();
      }, delay);
    };

    animateDot(dot1Scale, 600);
    animateDot(dot2Scale, 800);
    animateDot(dot3Scale, 1000);

    // Navigate after 3 seconds
    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      {/* Background glow */}
      <View style={[styles.glow, styles.glowTop]} />
      <View style={[styles.glow, styles.glowBottom]} />

      {/* Main content */}
      <View style={styles.content}>

        {/* Film icon */}
        <Animated.View style={[styles.iconContainer, {
          opacity,
          transform: [{ scale }]
        }]}>
          <Ionicons name="film-outline" size={96} color="#e50914" />
        </Animated.View>

        {/* App name */}
        <Animated.Text style={[styles.appName, { opacity: textOpacity }]}>
          CinePass
        </Animated.Text>

        {/* Dots */}
        <View style={styles.dotsContainer}>
          <Animated.View style={[styles.dot, {
            transform: [{ scale: dot1Scale }]
          }]} />
          <Animated.View style={[styles.dot, {
            transform: [{ scale: dot2Scale }]
          }]} />
          <Animated.View style={[styles.dot, {
            transform: [{ scale: dot3Scale }]
          }]} />
        </View>

        {/* Subtitle */}
        <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
          YOUR SEAT AWAITS
        </Animated.Text>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#e50914',
    opacity: 0.08,
  },
  glowTop: {
    top: height * 0.15,
    left: width * 0.1,
  },
  glowBottom: {
    bottom: height * 0.15,
    right: width * 0.1,
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 16,
  },
  appName: {
    fontSize: 56,
    color: '#ffffff',
    letterSpacing: 8,
    fontFamily: 'CinzelBold',
    marginBottom: 16,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    marginBottom: 16,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e50914',
  },
  subtitle: {
    color: '#a0a0a0',
    letterSpacing: 6,
    fontSize: 12,
    marginTop: 8,
    fontFamily: 'CinzelRegular',
  },
});