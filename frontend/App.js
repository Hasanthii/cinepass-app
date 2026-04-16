import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts, Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import MovieListScreen from './src/screens/movies/MovieListScreen';
import MovieDetailScreen from './src/screens/movies/MovieDetailScreen';
import AddMovieScreen from './src/screens/movies/AddMovieScreen';
import EditMovieScreen from './src/screens/movies/EditMovieScreen';

const Stack = createNativeStackNavigator();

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
        <Stack.Screen name="MovieList" component={MovieListScreen} />
        <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />
        <Stack.Screen name="AddMovie" component={AddMovieScreen} />
        <Stack.Screen name="EditMovie" component={EditMovieScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}