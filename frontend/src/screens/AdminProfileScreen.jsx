import { useState, useEffect, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../services/api';

// ── Management modules that are actually built ──────────────────────────────
// Route names must match exactly what is registered in App.js
const MODULES = [
  {
    id: 'movies',
    title: 'Movie Management',
    subtitle: 'Add, edit, delete movies',
    icon: 'film-outline',
    iconColor: '#e50914',
    iconBg: 'rgba(229,9,20,0.15)',
    route: 'AdminMovieManagement', // Dedicated admin movie management screen
  },
  {
    id: 'halls',
    title: 'Hall Management',
    subtitle: 'Manage cinema halls',
    icon: 'business-outline',
    iconColor: '#e50914',
    iconBg: 'rgba(229,9,20,0.15)',
    route: 'AdminHallManagement', // Dedicated admin hall management screen
  },
  {
    id: 'seats',
    title: 'Seat Management',
    subtitle: 'Configure seat layouts',
    icon: 'grid-outline',
    iconColor: '#4ade80',
    iconBg: 'rgba(74,222,128,0.15)',
    route: 'AdminSeatManagement', // Stack screen name
  },
  {
    id: 'promotions',
    title: 'Promotions & Discounts',
    subtitle: 'Create discount codes',
    icon: 'pricetag-outline',
    iconColor: '#facc15',
    iconBg: 'rgba(250,204,21,0.15)',
    route: 'AdminPromotionList', // Stack screen name
  },
  {
    id: 'feedback',
    title: 'Feedback & Reviews',
    subtitle: 'Manage user feedback',
    icon: 'chatbubbles-outline',
    iconColor: '#ec4899', // pinkish
    iconBg: 'rgba(236,72,153,0.15)',
    route: 'AdminFeedbackDashboard',
  },
  {
    id: 'bookings',
    title: 'Booking Management',
    subtitle: 'View, confirm, cancel, delete bookings',
    icon: 'ticket-outline',
    iconColor: '#38bdf8',
    iconBg: 'rgba(56,189,248,0.15)',
    route: 'AdminBookings',
  },
  {
    id: 'payments',
    title: 'Payment History',
    subtitle: 'All transactions and refunds',
    icon: 'card-outline',
    iconColor: '#a78bfa',
    iconBg: 'rgba(167,139,250,0.15)',
    route: 'PaymentHistory',
  },
];

export default function AdminProfileScreen({ navigation }) {
  const [userData, setUserData] = useState(null);
  const [stats, setStats] = useState({ movies: 0, halls: 0, feedbackPending: 0 });
  const [loadingStats, setLoadingStats] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // ── Load user data from AsyncStorage ──────────────────────────────────────
  useEffect(() => {
    const loadUser = async () => {
      try {
        const stored =
          (await AsyncStorage.getItem('user')) ||
          (await AsyncStorage.getItem('userData'));
        if (stored) setUserData(JSON.parse(stored));
      } catch (e) {
        console.log('Failed to load user data', e);
      }
    };
    loadUser();
  }, []);

  // ── Fetch live stats ──────────────────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      const fetchStats = async () => {
        try {
          const [moviesRes, hallsRes, feedbackRes] = await Promise.allSettled([
            API.get('/movies'),
            API.get('/halls'),
            API.get('/feedback/stats'),
          ]);

          setStats({
            movies:
              moviesRes.status === 'fulfilled'
                ? (moviesRes.value.data?.data ?? moviesRes.value.data?.movies ?? moviesRes.value.data)?.length ?? 0
                : 0,
            halls:
              hallsRes.status === 'fulfilled'
                ? (hallsRes.value.data?.data ?? hallsRes.value.data?.halls ?? hallsRes.value.data)?.length ?? 0
                : 0,
            feedbackPending:
              feedbackRes.status === 'fulfilled'
                ? feedbackRes.value.data?.data?.pending ?? 0
                : 0,
          });
        } catch (e) {
          console.log('Stats fetch error', e);
        } finally {
          setLoadingStats(false);
        }
      };
      fetchStats();
    }, [])
  );

  // ── Entrance animation ────────────────────────────────────────────────────
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // ── Logout ────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.multiRemove(['token', 'user', 'userToken', 'userData']);
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  // ── Stat card ─────────────────────────────────────────────────────────────
  const StatCard = ({ label, value, icon, color }) => (
    <View style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{loadingStats ? '—' : value}</Text>
    </View>
  );

  // ── Module card ───────────────────────────────────────────────────────────
  const ModuleCard = ({ item }) => (
    <TouchableOpacity
      style={styles.moduleCard}
      activeOpacity={0.75}
      onPress={() => navigation.navigate(item.route)}
    >
      <View style={[styles.moduleIconWrap, { backgroundColor: item.iconBg }]}>
        <Ionicons name={item.icon} size={22} color={item.iconColor} />
        {item.id === 'feedback' && stats.feedbackPending > 0 && (
           <View style={{ position: 'absolute', top: -2, right: -2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFC107' }} />
        )}
      </View>
      <View style={styles.moduleText}>
        <Text style={styles.moduleTitle}>{item.title}</Text>
        <Text style={styles.moduleSubtitle}>{item.subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#a0a0a0" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <Animated.View
        style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
      >
        <View style={styles.headerLeft}>
          <View style={styles.logoRow}>
            <Ionicons name="grid" size={20} color="#e50914" />
            <Text style={styles.headerTitle}>Admin Panel</Text>
          </View>
          <Text style={styles.headerSub}>
            Welcome, {userData?.name ?? 'Admin'}
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={16} color="#fff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Overview ───────────────────────────────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard label="Movies"     value={stats.movies} icon="film-outline"     color="#e50914" />
            <StatCard label="Halls"      value={stats.halls}  icon="business-outline" color="#e50914" />
          </View>
        </Animated.View>

        {/* ── Management Modules ─────────────────────────────────────── */}
        <Text style={[styles.sectionTitle, { marginTop: 28 }]}>Management Modules</Text>
        <View style={styles.moduleList}>
          {MODULES.map((item) => (
            <ModuleCard key={item.id} item={item} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const CARD_BG = '#12122a';
const BORDER  = 'rgba(255,255,255,0.07)';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },

  /* ── Header ──────────────────────────────────────────────────────────── */
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  headerLeft: {
    flex: 1,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 22,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    letterSpacing: 1,
  },
  headerSub: {
    fontSize: 13,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    marginLeft: 28,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  logoutText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'CinzelRegular',
  },

  /* ── Scroll ──────────────────────────────────────────────────────────── */
  scroll: { flex: 1 },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  /* ── Section title ───────────────────────────────────────────────────── */
  sectionTitle: {
    fontSize: 13,
    color: '#e50914',
    fontFamily: 'CinzelBold',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 14,
  },

  /* ── Stats ───────────────────────────────────────────────────────────── */
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: CARD_BG,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 12,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 28,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
  },

  /* ── Modules ─────────────────────────────────────────────────────────── */
  moduleList: {
    gap: 10,
  },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    gap: 14,
  },
  moduleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moduleText: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 14,
    color: '#ffffff',
    fontFamily: 'CinzelBold',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  moduleSubtitle: {
    fontSize: 12,
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
  },
});
