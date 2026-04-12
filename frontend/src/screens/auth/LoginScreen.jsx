import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity } from 'react-native';

export default function LoginScreen() {
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>🎬</Text>
          <Text style={styles.appName}>CinePass</Text>
          <Text style={styles.subtitle}>Your Movie Ticket App</Text>
        </View>

        {/* Form will go here */}
        <View style={styles.form}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.desc}>Sign in to continue</Text>

            {/* Email Input */}
            <Text style={styles.label}>Email</Text>
            <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
            />

            {/* Password Input */}
            <Text style={styles.label}>Password</Text>
            <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
            />

            {/* Login Button */}
            <TouchableOpacity style={styles.loginBtn}>
                <Text style={styles.loginBtnText}>Login</Text>
            </TouchableOpacity>

            </View>

      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    fontSize: 60,
  },
  appName: {
    fontSize: FONTS.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sm,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  form: {
    backgroundColor: COLORS.card,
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
  backgroundColor: COLORS.input,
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