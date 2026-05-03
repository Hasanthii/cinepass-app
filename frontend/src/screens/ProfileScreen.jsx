import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../services/api';

export default function ProfileScreen({ navigation }) {
    const [userData, setUserData] = useState(null);
    const [bookingCount, setBookingCount] = useState(0);

    const loadUserData = async () => {
        try {
            let stored = await AsyncStorage.getItem('user');
            if (!stored) {
                stored = await AsyncStorage.getItem('userData');
            }
            if (stored) {
                setUserData(JSON.parse(stored));
            }
            // Fetch booking count
            // Assuming there's a /bookings/my endpoint, fallback to 0 if fails
            try {
                // const res = await API.get('/bookings/my');
                // setBookingCount(res.data.data?.length || 0);
            } catch (err) {
                console.log('Error fetching bookings count', err);
            }
        } catch (error) {
            console.log('Error loading user data', error);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadUserData();
        }, [])
    );

    const handleLogout = () => {
        Alert.alert('Logout', 'Are you sure you want to logout?', [
            { text: 'Cancel', style: 'cancel' },
            { 
                text: 'Logout', 
                style: 'destructive',
                onPress: async () => {
                    await AsyncStorage.multiRemove(['token', 'user', 'userToken', 'userData']);
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'Login' }],
                    });
                }
            }
        ]);
    };

    const ActionItem = ({ icon, iconBg, iconColor, title, subtitle, onPress }) => (
        <TouchableOpacity style={styles.actionCard} onPress={onPress}>
            <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
                <Ionicons name={icon} size={24} color={iconColor} />
            </View>
            <View style={styles.actionText}>
                <Text style={styles.actionTitle}>{title}</Text>
                <Text style={styles.actionSubtitle}>{subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#a0a0a0" />
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Ionicons name="film" size={24} color="#e50914" />
                <Text style={styles.headerTitle}>CinePass</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* User Info Card */}
                <View style={styles.userInfoCard}>
                    <View style={styles.avatarCircle}>
                        <Ionicons name="person" size={30} color="#e50914" />
                    </View>
                    <View style={styles.userInfoText}>
                        <Text style={styles.username}>
                            {userData?.name ? userData.name.toUpperCase() : 'USER'}
                        </Text>
                        <Text style={styles.email}>
                            {userData?.email || 'user@cinepass.com'}
                        </Text>
                        <Text style={styles.bookingCount}>
                            {bookingCount} bookings
                        </Text>
                    </View>
                </View>

                <Text style={styles.sectionLabel}>Quick Actions</Text>

                {/* Action Items */}
                <ActionItem 
                    icon="ticket-outline"
                    iconBg="rgba(229,9,20,0.2)"
                    iconColor="#e50914"
                    title="My Bookings"
                    subtitle="View your ticket history"
                    onPress={() => navigation.navigate('Tickets')} // Assuming Tickets tab handles it or a MyBookings screen
                />

                <ActionItem 
                    icon="chatbubble-outline"
                    iconBg="rgba(29,158,117,0.2)"
                    iconColor="#1D9E75"
                    title="Submit Feedback"
                    subtitle="Share your experience"
                    onPress={() => navigation.navigate('FeedbackForm')}
                />

                <ActionItem 
                    icon="star-half-outline"
                    iconBg="rgba(236,72,153,0.2)"
                    iconColor="#ec4899"
                    title="My Feedbacks"
                    subtitle="View your past reviews"
                    onPress={() => navigation.navigate('FeedbackForm')}
                />

                {userData?.role?.toString().toLowerCase().trim() === 'admin' && (
                    <ActionItem 
                        icon="business-outline"
                        iconBg="rgba(229,9,20,0.2)"
                        iconColor="#e50914"
                        title="Hall Management"
                        subtitle="Manage halls and showtimes"
                        onPress={() => navigation.navigate('AdminHallManagement')}
                    />
                )}

                <ActionItem 
                    icon="pricetag-outline"
                    iconBg="rgba(186,117,23,0.2)"
                    iconColor="#BA7517"
                    title="Promotions"
                    subtitle="View available offers"
                    onPress={() => navigation.navigate('Promotions')}
                />

                <ActionItem 
                    icon="log-out-outline"
                    iconBg="rgba(229,9,20,0.2)"
                    iconColor="#e50914"
                    title="Logout"
                    subtitle="Sign out of your account"
                    onPress={handleLogout}
                />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a1a',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 56,
        paddingBottom: 20,
        paddingHorizontal: 20,
        backgroundColor: '#0a0a1a',
        gap: 8,
    },
    headerTitle: {
        fontSize: 22,
        color: '#ffffff',
        fontFamily: 'CinzelBold',
    },
    content: {
        padding: 20,
        paddingBottom: 100,
    },
    userInfoCard: {
        backgroundColor: '#1a0a0a', // dark red tint fallback
        borderRadius: 16,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    avatarCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(229,9,20,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    userInfoText: {
        flex: 1,
    },
    username: {
        fontFamily: 'CinzelBold',
        color: '#fff',
        fontSize: 18,
    },
    email: {
        fontFamily: 'CinzelRegular',
        color: '#a0a0a0',
        fontSize: 13,
        marginTop: 2,
    },
    bookingCount: {
        fontFamily: 'CinzelRegular',
        color: '#e50914',
        fontSize: 12,
        marginTop: 4,
    },
    sectionLabel: {
        fontFamily: 'CinzelBold',
        color: '#fff',
        fontSize: 18,
        marginTop: 24,
        marginBottom: 12,
    },
    actionCard: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    iconWrap: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionText: {
        flex: 1,
    },
    actionTitle: {
        fontFamily: 'CinzelBold',
        color: '#fff',
        fontSize: 15,
        marginBottom: 2,
    },
    actionSubtitle: {
        fontFamily: 'CinzelRegular',
        color: '#a0a0a0',
        fontSize: 12,
    },
});
