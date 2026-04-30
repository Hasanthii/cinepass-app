import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFonts, Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import { Ionicons } from '@expo/vector-icons';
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
import SeatSelectionScreen from './src/screens/seats/SeatSelectionScreen';
import SeatManagementScreen from './src/screens/seats/SeatManagementScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#e50914',
        tabBarInactiveTintColor: '#a0a0a0',
        tabBarStyle: {
          backgroundColor: '#1a1a2e',
          borderTopColor: '#2a2a3e',
        },
      })}
    >
      <Tab.Screen name="Home" component={MovieListScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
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
      </Stack.Navigator>
    </NavigationContainer>
  );
}