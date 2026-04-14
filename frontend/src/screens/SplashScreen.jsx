import { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
  // Animation values
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(20);
  const subtitleOpacity = useSharedValue(0);
  const glowSize = useSharedValue(20);

  // Dot animations
  const dot1Scale = useSharedValue(1);
  const dot2Scale = useSharedValue(1);
  const dot3Scale = useSharedValue(1);

  useEffect(() => {
    // Main logo animation
    opacity.value = withTiming(1, { duration: 800 });
    scale.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.ease) });

    // Glow animation
    glowSize.value = withRepeat(
      withSequence(
        withTiming(40, { duration: 1000 }),
        withTiming(20, { duration: 1000 })
      ),
      -1,
      true
    );

    // Text animation
    textOpacity.value = withDelay(300, withTiming(1, { duration: 800 }));
    textY.value = withDelay(300, withTiming(0, { duration: 800 }));

    // Subtitle animation
    subtitleOpacity.value = withDelay(1000, withTiming(1, { duration: 800 }));

    // Dot animations
    dot1Scale.value = withDelay(600, withRepeat(
      withSequence(
        withTiming(1.5, { duration: 750 }),
        withTiming(1, { duration: 750 })
      ), -1, true
    ));
    dot2Scale.value = withDelay(800, withRepeat(
      withSequence(
        withTiming(1.5, { duration: 750 }),
        withTiming(1, { duration: 750 })
      ), -1, true
    ));
    dot3Scale.value = withDelay(1000, withRepeat(
      withSequence(
        withTiming(1.5, { duration: 750 }),
        withTiming(1, { duration: 750 })
      ), -1, true
    ));

    // Navigate to Login after 3 seconds
    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  // Animated styles
  const logoStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const dot1Style = useAnimatedStyle(() => ({
    transform: [{ scale: dot1Scale.value }],
    opacity: dot1Scale.value > 1 ? 1 : 0.5,
  }));

  const dot2Style = useAnimatedStyle(() => ({
    transform: [{ scale: dot2Scale.value }],
    opacity: dot2Scale.value > 1 ? 1 : 0.5,
  }));

  const dot3Style = useAnimatedStyle(() => ({
    transform: [{ scale: dot3Scale.value }],
    opacity: dot3Scale.value > 1 ? 1 : 0.5,
  }));

  return (
    <View style={styles.container}>

      {/* Background glow effects */}
      <View style={[styles.glow, styles.glowTop]} />
      <View style={[styles.glow, styles.glowBottom]} />

      {/* Main content */}
      <View style={styles.content}>

        {/* Film icon */}
        <Animated.View style={[styles.iconContainer, logoStyle]}>
          <Ionicons
            name="film-outline"
            size={96}
            color="#e50914"
          />
        </Animated.View>

        {/* App name */}
        <Animated.Text style={[styles.appName, textStyle]}>
          CinePass
        </Animated.Text>

        {/* Dots */}
        <View style={styles.dotsContainer}>
          <Animated.View style={[styles.dot, dot1Style]} />
          <Animated.View style={[styles.dot, dot2Style]} />
          <Animated.View style={[styles.dot, dot3Style]} />
        </View>

        {/* Subtitle */}
        <Animated.Text style={[styles.subtitle, subtitleStyle]}>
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
    gap: 16,
  },
  iconContainer: {
    marginBottom: 8,
  },
  appName: {
    fontSize: 56,
    color: '#ffffff',
    letterSpacing: 8,
    fontFamily: 'CinzelBold',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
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