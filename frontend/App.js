import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts, Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import { AuthProvider, AuthContext } from './src/navigation/AuthContext';
import { useContext } from 'react';

// Auth Screens
import LoginScreen from './src/screens/auth/LoginScreen';
import SignupScreen from './src/screens/auth/SignupScreen';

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