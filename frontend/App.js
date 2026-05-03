import { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFonts, Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import MovieListScreen from './src/screens/movies/MovieListScreen';
import MovieDetailScreen from './src/screens/movies/MovieDetailScreen';
import AddMovieScreen from './src/screens/movies/AddMovieScreen';
import EditMovieScreen from './src/screens/movies/EditMovieScreen';
import HallListScreen from './src/screens/halls/HallListScreen';
import AddHallScreen from './src/screens/halls/AddHallScreen';
import EditHallScreen from './src/screens/halls/EditHallScreen';
import AddShowtimeScreen from './src/screens/halls/AddShowtimeScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import AdminProfileScreen from './src/screens/AdminProfileScreen';
import AdminMovieManagementScreen from './src/screens/admin/AdminMovieManagementScreen';
import AdminHallManagementScreen from './src/screens/admin/AdminHallManagementScreen';
import AdminSeatManagementScreen from './src/screens/admin/AdminSeatManagementScreen';
import SeatSelectionScreen from './src/screens/seats/SeatSelectionScreen';
import SeatManagementScreen from './src/screens/seats/SeatManagementScreen';

// Booking & Payment Screens
import BookingConfirmScreen from './src/screens/booking/BookingConfirmScreen';
import CheckoutScreen from './src/screens/booking/CheckoutScreen';
import BookingSuccessScreen from './src/screens/booking/BookingSuccessScreen';
import MyBookingsScreen from './src/screens/booking/MyBookingsScreen';
import BookingDetailScreen from './src/screens/booking/BookingDetailScreen';
import AdminBookingsScreen from './src/screens/booking/AdminBookingsScreen';
import PaymentHistoryScreen from './src/screens/payment/PaymentHistoryScreen';

// Promotions Screens
import PromotionsScreen from './src/screens/promotions/PromotionsScreen';
import PromotionDetailScreen from './src/screens/promotions/PromotionDetailScreen';
import ApplyPromoScreen from './src/screens/promotions/ApplyPromoScreen';
import AdminPromotionListScreen from './src/screens/admin/promotions/AdminPromotionListScreen';
import AdminAddPromotionScreen from './src/screens/admin/promotions/AdminAddPromotionScreen';
import AdminEditPromotionScreen from './src/screens/admin/promotions/AdminEditPromotionScreen';

// Feedback Screens (User)
import FeedbackFormScreen from './src/screens/feedback/FeedbackFormScreen';
import MyFeedbackScreen from './src/screens/feedback/MyFeedbackScreen';
import FeedbackSuccessScreen from './src/screens/feedback/FeedbackSuccessScreen';

// Feedback Screens (Admin)
import AdminFeedbackDashboard from './src/screens/admin/feedback/AdminFeedbackDashboard';
import AdminFeedbackListScreen from './src/screens/admin/feedback/AdminFeedbackListScreen';
import AdminFeedbackDetailScreen from './src/screens/admin/feedback/AdminFeedbackDetailScreen';
import AdminFeedbackReplyScreen from './src/screens/admin/feedback/AdminFeedbackReplyScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabNavigator() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('user').then((stored) => {
      if (stored) {
        const user = JSON.parse(stored);
        setIsAdmin(user?.role === 'admin');
      }
    });
  }, []);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1a1a2e',
          borderTopColor: 'rgba(255,255,255,0.1)',
          borderTopWidth: 0.5,
          height: 60,
          paddingBottom: 8,
          paddingTop: 4,
        },
        tabBarActiveTintColor: '#e50914',
        tabBarInactiveTintColor: '#a0a0a0',
        tabBarLabelStyle: {
          fontFamily: 'CinzelRegular',
          fontSize: 10,
        },
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={MovieListScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen 
        name="Search" 
        component={MovieListScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen 
        name="Offers" 
        component={PromotionsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="pricetag-outline" size={size} color={color} />
          ),
          tabBarBadge: 3,
          tabBarBadgeStyle: { backgroundColor: '#e50914' },
        }}
      />
      <Tab.Screen 
        name="Tickets" 
        component={MyBookingsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="ticket-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={isAdmin ? AdminProfileScreen : ProfileScreen}
        options={{
          tabBarLabel: isAdmin ? 'Admin' : 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name={isAdmin ? 'shield-checkmark-outline' : 'person-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    CinzelRegular: Cinzel_400Regular,
    CinzelBold: Cinzel_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        
        {/* Main Application Flow */}
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        <Stack.Screen name="Home" component={MainTabNavigator} />
        
        {/* Fallback alias for legacy/deprecated 'MovieList' navigation */}
        <Stack.Screen name="MovieList" component={MainTabNavigator} />
        
        {/* Full Screen Modals/Details */}
        <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />
        <Stack.Screen name="AddMovie" component={AddMovieScreen} />
        <Stack.Screen name="EditMovie" component={EditMovieScreen} />

        {/* Hall & Showtime Management */}
        <Stack.Screen name="HallList" component={HallListScreen} />
        <Stack.Screen name="AddHall" component={AddHallScreen} />
        <Stack.Screen name="EditHall" component={EditHallScreen} />
        <Stack.Screen name="AddShowtime" component={AddShowtimeScreen} />

        {/* Seat Management */}
        <Stack.Screen name="SeatSelection" component={SeatSelectionScreen} />
        <Stack.Screen name="SeatManagement" component={SeatManagementScreen} />

        {/* Promotions (User) */}
        <Stack.Screen name="Promotions" component={PromotionsScreen} />
        <Stack.Screen name="PromotionDetail" component={PromotionDetailScreen} />
        <Stack.Screen name="ApplyPromo" component={ApplyPromoScreen} />
        
        {/* Feedback (User) */}
        <Stack.Screen name="FeedbackForm" component={FeedbackFormScreen} />
        <Stack.Screen name="MyFeedback" component={MyFeedbackScreen} />
        <Stack.Screen name="FeedbackSuccess" component={FeedbackSuccessScreen} />

        {/* Admin Screens */}
        <Stack.Screen name="AdminMovieManagement" component={AdminMovieManagementScreen} />
        <Stack.Screen name="AdminHallManagement" component={AdminHallManagementScreen} />
        <Stack.Screen name="AdminSeatManagement" component={AdminSeatManagementScreen} />

        {/* Promotions (Admin) */}
        <Stack.Screen name="AdminPromotionList" component={AdminPromotionListScreen} />
        <Stack.Screen name="AdminAddPromotion" component={AdminAddPromotionScreen} />
        <Stack.Screen name="AdminEditPromotion" component={AdminEditPromotionScreen} />

        {/* Feedback (Admin) */}
        <Stack.Screen name="AdminFeedbackDashboard" component={AdminFeedbackDashboard} />
        <Stack.Screen name="AdminFeedbackList" component={AdminFeedbackListScreen} />
        <Stack.Screen name="AdminFeedbackDetail" component={AdminFeedbackDetailScreen} />
        <Stack.Screen name="AdminFeedbackReply" component={AdminFeedbackReplyScreen} />

        {/* Booking & Payment */}
        <Stack.Screen name="BookingConfirm" component={BookingConfirmScreen} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} />
        <Stack.Screen name="BookingSuccess" component={BookingSuccessScreen} />
        <Stack.Screen name="MyBookings" component={MyBookingsScreen} />
        <Stack.Screen name="BookingDetail" component={BookingDetailScreen} />
        <Stack.Screen name="AdminBookings" component={AdminBookingsScreen} />
        <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} />

      </Stack.Navigator>
    </NavigationContainer>
  );
}