import { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../../services/api';

export default function MovieDetailScreen({ route, navigation }) {
    const { movieId } = route.params;
    const [movie, setMovie] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        checkRole();
        fetchMovie();
    }, []);

    const checkRole = async () => {
        try {
            let raw = await AsyncStorage.getItem('user');
            if (!raw) raw = await AsyncStorage.getItem('userData');
            if (raw) {
                const u = JSON.parse(raw);
                setIsAdmin(u.role === 'admin');
            }
        } catch (err) {
            console.log('Error reading role', err);
        }
    };

    const fetchMovie = async () => {
        try {
            const response = await API.get(`/movies/${movieId}`);
            if (response.data.success) {
                setMovie(response.data.data);
            }
        } catch (err) {
            console.log('Error:', err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = () => {
        Alert.alert(
            'Delete Movie',
            `Are you sure you want to delete "${movie.title}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await API.delete(`/movies/${movieId}`);
                            Alert.alert('Success', 'Movie deleted successfully');
                            navigation.goBack();
                        } catch (err) {
                            Alert.alert('Error', 'Failed to delete movie');
                        }
                    }
                }
            ]
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#e50914" />
            </View>
        );
    }

    if (!movie) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.errorText}>Movie not found</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                {/* Poster */}
                <View style={styles.posterContainer}>
                    <Image
                        source={{
                            uri: movie.posterImage ||
                                'https://via.placeholder.com/400x500/1a1a2e/e50914?text=No+Poster'
                        }}
                        style={styles.poster}
                        resizeMode="cover"
                    />
                    {/* Gradient overlay */}
                    <View style={styles.posterOverlay} />

                    {/* Back button */}
                    <TouchableOpacity
                        style={styles.backBtn}
                        onPress={() => navigation.goBack()}
                    >
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>

                    {/* Action buttons */}
                    {isAdmin && (
                        <View style={styles.actionBtns}>
                            <TouchableOpacity
                                style={styles.editBtn}
                                onPress={() => navigation.navigate('EditMovie', { movieId })}
                            >
                                <Ionicons name="pencil" size={20} color="#fff" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.deleteBtn}
                                onPress={handleDelete}
                            >
                                <Ionicons name="trash" size={20} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Movie Info */}
                <View style={styles.infoContainer}>

                    {/* Title and Rating */}
                    <View style={styles.titleRow}>
                        <Text style={styles.title}>{movie.title}</Text>
                        <Text style={styles.ratingBadge}>{movie.rating}</Text>
                    </View>

                    {/* Meta info */}
                    <View style={styles.metaRow}>
                        <View style={styles.metaItem}>
                            <Ionicons name="film-outline" size={16} color="#e50914" />
                            <Text style={styles.metaText}>{movie.genre}</Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Ionicons name="time-outline" size={16} color="#e50914" />
                            <Text style={styles.metaText}>{movie.duration} min</Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Ionicons name="language-outline" size={16} color="#e50914" />
                            <Text style={styles.metaText}>{movie.language}</Text>
                        </View>
                    </View>

                    {/* Description */}
                    <Text style={styles.sectionLabel}>Synopsis</Text>
                    <Text style={styles.description}>{movie.description}</Text>

                    {/* Director */}
                    <Text style={styles.sectionLabel}>Director</Text>
                    <Text style={styles.sectionValue}>{movie.director}</Text>

                    {/* Cast */}
                    <Text style={styles.sectionLabel}>Cast</Text>
                    <View style={styles.castContainer}>
                        {movie.cast.map((actor, index) => (
                            <View key={index} style={styles.castBadge}>
                                <Text style={styles.castName}>{actor}</Text>
                            </View>
                        ))}
                    </View>

                    {/* Release Date */}
                    <Text style={styles.sectionLabel}>Release Date</Text>
                    <Text style={styles.sectionValue}>
                        {new Date(movie.releaseDate).toDateString()}
                    </Text>

                </View>
            </ScrollView>

            {/* Entry Point CTA */}
            <View style={styles.bottomBar}>
                <TouchableOpacity
                    style={styles.bottomBtn}
                    activeOpacity={0.9}
                    onPress={() => navigation.navigate('HallList', { movieId })}
                >
                    <Ionicons name="business-outline" size={18} color="#fff" />
                    <Text style={styles.bottomBtnText}>SELECT HALL</Text>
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
    scrollContent: {
        paddingBottom: 110,
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: '#0a0a1a',
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        color: '#ffffff',
        fontFamily: 'CinzelRegular',
    },
    posterContainer: {
        height: 400,
        position: 'relative',
    },
    poster: {
        width: '100%',
        height: '100%',
    },
    posterOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(10, 10, 26, 0.4)',
    },
    backBtn: {
        position: 'absolute',
        top: 50,
        left: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionBtns: {
        position: 'absolute',
        top: 50,
        right: 20,
        flexDirection: 'row',
        gap: 8,
    },
    editBtn: {
        backgroundColor: 'rgba(0,0,0,0.5)',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    deleteBtn: {
        backgroundColor: 'rgba(229, 9, 20, 0.7)',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    infoContainer: {
        padding: 20,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    title: {
        fontSize: 24,
        color: '#ffffff',
        fontFamily: 'CinzelBold',
        flex: 1,
        marginRight: 12,
    },
    ratingBadge: {
        color: '#e50914',
        fontSize: 12,
        fontFamily: 'CinzelBold',
        borderWidth: 1,
        borderColor: '#e50914',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    metaRow: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 24,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        color: '#a0a0a0',
        fontSize: 13,
        fontFamily: 'CinzelRegular',
    },
    sectionLabel: {
        fontSize: 12,
        color: '#e50914',
        fontFamily: 'CinzelBold',
        letterSpacing: 2,
        marginBottom: 8,
        marginTop: 16,
    },
    description: {
        color: '#cccccc',
        fontSize: 14,
        lineHeight: 22,
        fontFamily: 'CinzelRegular',
    },
    sectionValue: {
        color: '#ffffff',
        fontSize: 14,
        fontFamily: 'CinzelRegular',
    },
    castContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    castBadge: {
        backgroundColor: '#1a1a2e',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#2a2a3e',
    },
    castName: {
        color: '#ffffff',
        fontSize: 12,
        fontFamily: 'CinzelRegular',
    },
    bottomBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: 16,
        backgroundColor: 'rgba(10,10,26,0.92)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.08)',
    },
    bottomBtn: {
        backgroundColor: '#e50914',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 10,
    },
    bottomBtnText: {
        color: '#ffffff',
        fontSize: 14,
        fontFamily: 'CinzelBold',
        letterSpacing: 3,
    },
});