import { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, ImageBackground, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import cinemaBg from '../../assets/cinema-bg.jpg';
import API from '../../services/api';
import { Ionicons } from '@expo/vector-icons';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {

    // Check if fields are empty
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setLoading(true);

      const response = await API.post('/auth/login', {
        email: email.toLowerCase(),
        password,
      });

      if (response.data.success) {
        Alert.alert('Success', `Welcome ${response.data.user.name}!`);
      }

    } catch (err) {
      const message = err.response?.data?.message || 'Login failed. Try again.';
      Alert.alert('Login Failed', message);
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

            <TouchableOpacity style={styles.loginBtn} 
              onPress={handleLogin}
              disabled={loading}>
              <Text style={styles.loginBtnText}>
                {loading ? 'Logging in...' : 'Login'}
              </Text>
            </TouchableOpacity>

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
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
  eyeText: {
  fontSize: 18,
},
});