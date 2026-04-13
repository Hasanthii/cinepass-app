import { useState, useContext } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, ImageBackground, Alert, ActivityIndicator } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import cinemaBg from '../../assets/cinema-bg.jpg';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../../navigation/AuthContext';
import { authAPI } from '../../services/api';

export default function LoginScreen({ navigation }) {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('test@example.com');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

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
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.inner}
        >
          <View style={styles.form}>
            <Text style={styles.title}>Your Seat Awaits..</Text>

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
                >
                <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={22}
                    color={COLORS.textMuted}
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

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                <Text style={styles.registerLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>

        </KeyboardAvoidingView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  inner: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  form: {
    backgroundColor: 'rgba(26, 26, 46, 0.85)',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONTS.xxl,
    color: COLORS.white,
    marginBottom: SPACING.md,
    textAlign: 'center',
    fontFamily: 'CinzelBold',
  },
  label: {
    fontSize: FONTS.sm,
    color: COLORS.textLight,
    marginBottom: SPACING.sm,
    fontFamily: 'CinzelRegular',
  },
  input: {
    backgroundColor: 'rgba(42, 42, 62, 0.9)',
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    fontSize: FONTS.md,
    color: COLORS.white,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  passwordContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(42, 42, 62, 0.9)',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    padding: SPACING.md,
    fontSize: FONTS.md,
    color: COLORS.white,
  },
  eyeBtn: {
    padding: SPACING.md,
  },
  eyeText: {
    fontSize: 18,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  loginBtnText: {
    color: COLORS.white,
    fontSize: FONTS.md,
    fontFamily: 'CinzelBold',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  registerText: {
    color: COLORS.textMuted,
    fontSize: FONTS.sm,
    fontFamily: 'CinzelRegular',
  },
  registerLink: {
    color: COLORS.primary,
    fontSize: FONTS.sm,
    fontFamily: 'CinzelBold',
  },
  disabled: {
    opacity: 0.6,
  },
  eyeText: {
    fontSize: 18,
  },
});