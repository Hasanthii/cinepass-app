import { useContext, useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFonts, Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import { AuthProvider, AuthContext } from './src/navigation/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

// Auth Screens
import LoginScreen from './src/screens/auth/LoginScreen';
import SignupScreen from './src/screens/auth/SignupScreen';

// Core Screens
import MovieListScreen from './src/screens/movies/MovieListScreen';
import PromotionsScreen from './src/screens/promotions/PromotionsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import AdminProfileScreen from './src/screens/AdminProfileScreen';

// App Screens
import BookingScreen from './src/screens/booking/BookingScreen';
import SeatSelectionScreen from './src/screens/seats/SeatSelectionScreen';
import BookingConfirmScreen from './src/screens/booking/BookingConfirmScreen';
import BookingSuccessScreen from './src/screens/booking/BookingSuccessScreen';
import MyBookingsScreen from './src/screens/booking/MyBookingsScreen';
import BookingDetailScreen from './src/screens/booking/BookingDetailScreen';
import AdminBookingsScreen from './src/screens/booking/AdminBookingsScreen';
import PaymentHistoryScreen from './src/screens/payment/PaymentHistoryScreen';
import PaymentScreen from './src/screens/payment/PaymentScreen';
import CancellationScreen from './src/screens/payment/CancellationScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabNavigator() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('userData').then((stored) => {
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
        component={MovieListScreen} // Placeholder since MyBookingsScreen is missing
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

function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
    </Stack.Navigator>
  );
}

function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Bookings" component={BookingScreen} />
      <Stack.Screen name="SeatSelection" component={SeatSelectionScreen} />
      <Stack.Screen name="BookingConfirm" component={BookingConfirmScreen} />
      <Stack.Screen name="BookingSuccess" component={BookingSuccessScreen} />
      <Stack.Screen name="MyBookings" component={MyBookingsScreen} />
      <Stack.Screen name="BookingDetail" component={BookingDetailScreen} />
      <Stack.Screen name="AdminBookings" component={AdminBookingsScreen} />
      <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} />
      <Stack.Screen
        name="Payment"
        component={PaymentScreen}
        options={{
          animationEnabled: true,
          transitionSpec: {
            open: { animation: 'timing', config: { duration: 300 } },
            close: { animation: 'timing', config: { duration: 300 } },
          },
        }}
      />
      <Stack.Screen
        name="Cancellation"
        component={CancellationScreen}
        options={{
          animationEnabled: true,
          transitionSpec: {
            open: { animation: 'timing', config: { duration: 300 } },
            close: { animation: 'timing', config: { duration: 300 } },
          },
        }}
      />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { token, loading } = useContext(AuthContext);

  if (loading) {
    return null;
  }

  return (
    <NavigationContainer>
      {token ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    CinzelRegular: Cinzel_400Regular,
    CinzelBold: Cinzel_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}