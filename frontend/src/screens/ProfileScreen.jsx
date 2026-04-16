import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen({ navigation }) {
    const handleLogout = async () => {
        Alert.alert('Logout', 'Are you sure you want to logout?', [
            { text: 'Cancel', style: 'cancel' },
            { 
                text: 'Logout', 
                style: 'destructive',
                onPress: async () => {
                    await AsyncStorage.removeItem('userToken');
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'Login' }],
                    });
                }
            }
        ]);
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Profile</Text>
            </View>

            <View style={styles.content}>
                <View style={styles.avatarContainer}>
                    <Ionicons name="person-circle-outline" size={100} color="#e50914" />
                    <Text style={styles.name}>Movie Fan</Text>
                    <Text style={styles.email}>user@cinepass.com</Text>
                </View>

                <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                    <Ionicons name="log-out-outline" size={24} color="#fff" />
                    <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a1a',
    },
    header: {
        paddingTop: 50,
        paddingBottom: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#1a1a2e',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 22,
        color: '#ffffff',
        fontFamily: 'CinzelBold',
        letterSpacing: 2,
    },
    content: {
        flex: 1,
        padding: 20,
        alignItems: 'center',
    },
    avatarContainer: {
        alignItems: 'center',
        marginTop: 40,
        marginBottom: 60,
    },
    name: {
        color: '#fff',
        fontSize: 24,
        fontFamily: 'CinzelBold',
        marginTop: 16,
    },
    email: {
        color: '#a0a0a0',
        fontSize: 14,
        fontFamily: 'CinzelRegular',
        marginTop: 8,
    },
    logoutBtn: {
        flexDirection: 'row',
        backgroundColor: '#e50914',
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        gap: 8,
        width: '100%',
        justifyContent: 'center',
    },
    logoutText: {
        color: '#ffffff',
        fontSize: 16,
        fontFamily: 'CinzelBold',
        letterSpacing: 2,
    },
});
