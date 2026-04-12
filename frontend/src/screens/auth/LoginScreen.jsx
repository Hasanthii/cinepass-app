import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, ImageBackground } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import cinemaBg from '../../assets/cinema-bg.jpg';

export default function LoginScreen() {
  return (
    <ImageBackground
        source={cinemaBg}
        style={styles.container}
        resizeMode="cover"
    >
        {/* Dark overlay so text is readable */}
        <View style={styles.overlay}>
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.inner}
        >
            {/* Header */}
            <View style={styles.header}>
            <Text style={styles.appName}>CinePass</Text>
            <Text style={styles.subtitle}>Your Movie Ticket App</Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.desc}>Sign in to continue</Text>

            <Text style={styles.label}>Email</Text>
            <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
            />

            <TouchableOpacity style={styles.loginBtn}>
                <Text style={styles.loginBtnText}>Login</Text>
            </TouchableOpacity>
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
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  appName: {
    fontSize: FONTS.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: FONTS.sm,
    color: COLORS.white,
    marginTop: 4,
  },
  form: {
    backgroundColor: 'rgba(26, 26, 46, 0.85)',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONTS.xl,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 4,
  },
  desc: {
    fontSize: FONTS.sm,
    color: COLORS.textMuted,
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: FONTS.sm,
    color: COLORS.textLight,
    marginBottom: SPACING.sm,
    fontWeight: '500',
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
    fontWeight: 'bold',
  },
});