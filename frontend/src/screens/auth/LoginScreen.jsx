import { useState, useContext, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, ImageBackground, Alert, ActivityIndicator, Dimensions, ScrollView, Animated } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import cinemaBg from '../../assets/cinema-bg.jpg';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../../navigation/AuthContext';
import { authAPI } from '../../services/api';

const { width, height } = Dimensions.get('window');

export default function LoginScreen({ navigation }) {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('test@example.com');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Animations
  const opacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(-20)).current;
  const formY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(logoY, {
        toValue: 0,
        duration: 600,
        delay: 200,
        useNativeDriver: true,
      }),
      Animated.timing(formY, {
        toValue: 0,
        duration: 600,
        delay: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      console.log('🔐 Attempting login with:', email);
      const response = await authAPI.login(email, password);
      console.log('✅ Login successful:', response.data);
      await login(response.data.token, response.data.user);
    } catch (error) {
      console.log('❌ Login error:', error);
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
      console.log('Message:', error.message);
      
      let errorMsg = 'Try again';
      if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      } else if (error.message === 'Network Error') {
        errorMsg = 'Cannot connect to server. Check API URL and ensure backend is running on port 5000';
      } else if (error.code === 'ECONNREFUSED') {
        errorMsg = 'Connection refused. Backend not running?';
      } else if (error.message) {
        errorMsg = error.message;
      }
      
      Alert.alert('Login Failed', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={cinemaBg}
      style={styles.container}
      resizeMode="cover"
    >
      {/* Dark gradient overlay */}
      <View style={styles.overlay} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Logo at top */}
          <Animated.View style={[
            styles.logoContainer,
            {
              opacity,
              transform: [{ translateY: logoY }]
            }
          ]}>
            <Ionicons name="film-outline" size={32} color="#e50914" />
            <Text style={styles.logoText}>CinePass</Text>
          </Animated.View>

          {/* Form in middle */}
          <Animated.View style={[
            styles.formContainer,
            {
              opacity,
              transform: [{ translateY: formY }]
            }
          ]}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Your Seat Awaits</Text>

            {/* Email Input */}
            <View style={styles.inputContainer}>
              <Ionicons
                name="mail-outline"
                size={20}
                color="#a0a0a0"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#a0a0a0"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color="#a0a0a0"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#a0a0a0"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color="#a0a0a0"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.disabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.loginBtnText}>Login</Text>
              )}
            </TouchableOpacity>

            {/* Register Link */}
            <View style={styles.registerRow}>
              <Text style={styles.registerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                <Text style={styles.registerLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>

          </Animated.View>

          {/* Bottom spacing */}
          <View style={styles.bottomSpace} />

        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 10, 26, 0.92)',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingTop: 60,
    paddingBottom: 40,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    marginBottom: 'auto',
  },
  logoText: {
    fontSize: 24,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
  },
  formContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: height * 0.15,
  },
  title: {
    fontSize: 36,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#a0a0a0',
    letterSpacing: 4,
    marginBottom: 48,
    fontFamily: 'CinzelRegular',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(26, 26, 46, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 16,
    paddingVertical: 16,
  },
  eyeBtn: {
    padding: 4,
  },
  loginBtn: {
    backgroundColor: '#e50914',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'CinzelBold',
    letterSpacing: 4,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerText: {
    color: '#a0a0a0',
    fontSize: 14,
    fontFamily: 'CinzelRegular',
  },
  registerLink: {
    color: '#e50914',
    fontSize: 14,
    fontFamily: 'CinzelBold',
  },
  disabled: {
    opacity: 0.6,
  },
  eyeText: {
    fontSize: 18,
  },
});