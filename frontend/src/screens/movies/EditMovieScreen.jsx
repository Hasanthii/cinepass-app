import { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    ActivityIndicator,
    StatusBar,
    Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../services/api';

export default function EditMovieScreen({ route, navigation }) {
    const { movieId } = route.params;
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [form, setForm] = useState({
        title: '',
        description: '',
        genre: '',
        duration: '',
        language: '',
        releaseDate: '',
        director: '',
        cast: '',
        posterImage: '',
        rating: 'PG',
        isActive: true,
    });

    const ratings = ['G', 'PG', 'PG-13', 'R'];

    useEffect(() => {
        fetchMovie();
    }, []);

    const fetchMovie = async () => {
        try {
            const response = await API.get(`/movies/${movieId}`);
            if (response.data.success) {
                const movie = response.data.data;
                setForm({
                    title: movie.title,
                    description: movie.description,
                    genre: movie.genre,
                    duration: movie.duration.toString(),
                    language: movie.language,
                    releaseDate: movie.releaseDate.split('T')[0],
                    director: movie.director,
                    cast: movie.cast.join(', '),
                    posterImage: movie.posterImage || '',
                    rating: movie.rating,
                    isActive: movie.isActive !== undefined ? movie.isActive : true,
                });
            }
        } catch (err) {
            console.log('Error:', err.message);
        } finally {
            setFetching(false);
        }
    };

    const updateForm = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const handleUpdate = async () => {
        if (!form.title || !form.description || !form.genre ||
            !form.duration || !form.language || !form.releaseDate ||
            !form.director || !form.cast) {
            Alert.alert('Error', 'Please fill in all required fields');
            return;
        }

        try {
            setLoading(true);
            const response = await API.put(`/movies/${movieId}`, {
                ...form,
                duration: parseInt(form.duration),
                cast: form.cast.split(',').map(c => c.trim()),
            });

            if (response.data.success) {
                Alert.alert(
                    'Success',
                    'Movie updated successfully!',
                    [{ text: 'OK', onPress: () => navigation.goBack() }]
                );
            }
        } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to update movie');
        } finally {
            setLoading(false);
        }
    };

    if (fetching) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#e50914" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backBtn}
                >
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Movie</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <Text style={styles.label}>Movie Title *</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.title}
                    onChangeText={v => updateForm('title', v)}
                />

                <Text style={styles.label}>Description *</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholderTextColor="#a0a0a0"
                    value={form.description}
                    onChangeText={v => updateForm('description', v)}
                    multiline
                    numberOfLines={4}
                />

                <Text style={styles.label}>Genre *</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.genre}
                    onChangeText={v => updateForm('genre', v)}
                />

                <Text style={styles.label}>Duration (minutes) *</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.duration}
                    onChangeText={v => updateForm('duration', v)}
                    keyboardType="numeric"
                />

                <Text style={styles.label}>Language *</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.language}
                    onChangeText={v => updateForm('language', v)}
                />

                <Text style={styles.label}>Release Date *</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.releaseDate}
                    onChangeText={v => updateForm('releaseDate', v)}
                />

                <Text style={styles.label}>Director *</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.director}
                    onChangeText={v => updateForm('director', v)}
                />

                <Text style={styles.label}>Cast * (comma separated)</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.cast}
                    onChangeText={v => updateForm('cast', v)}
                />

                <Text style={styles.label}>Poster Image URL</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#a0a0a0"
                    value={form.posterImage}
                    onChangeText={v => updateForm('posterImage', v)}
                />

                <Text style={styles.label}>Age Rating</Text>
                <View style={styles.ratingContainer}>
                    {ratings.map(r => (
                        <TouchableOpacity
                            key={r}
                            style={[
                                styles.ratingBtn,
                                form.rating === r && styles.ratingBtnActive
                            ]}
                            onPress={() => updateForm('rating', r)}
                        >
                            <Text style={[
                                styles.ratingBtnText,
                                form.rating === r && styles.ratingBtnTextActive
                            ]}>
                                {r}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Is Active Toggle */}
                <View style={styles.switchContainer}>
                    <Text style={styles.switchLabel}>Movie is Active (Visible to users)</Text>
                    <Switch
                        value={form.isActive}
                        onValueChange={(v) => updateForm('isActive', v)}
                        trackColor={{ false: '#3e3e3e', true: '#e50914' }}
                        thumbColor={form.isActive ? '#ffffff' : '#a0a0a0'}
                    />
                </View>

                <TouchableOpacity
                    style={styles.submitBtn}
                    onPress={handleUpdate}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitBtnText}>UPDATE MOVIE</Text>
                    )}
                </TouchableOpacity>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a1a',
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: '#0a0a1a',
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 50,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#1a1a2e',
    },
    backBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        color: '#ffffff',
        fontFamily: 'CinzelBold',
        letterSpacing: 2,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    label: {
        fontSize: 12,
        color: '#e50914',
        fontFamily: 'CinzelBold',
        letterSpacing: 1,
        marginBottom: 8,
        marginTop: 16,
    },
    input: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 14,
        fontSize: 14,
        color: '#ffffff',
        borderWidth: 1,
        borderColor: '#2a2a3e',
        fontFamily: 'CinzelRegular',
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    ratingContainer: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 4,
    },
    ratingBtn: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#2a2a3e',
        backgroundColor: '#1a1a2e',
    },
    ratingBtnActive: {
        backgroundColor: '#e50914',
        borderColor: '#e50914',
    },
    ratingBtnText: {
        color: '#a0a0a0',
        fontFamily: 'CinzelBold',
        fontSize: 13,
    },
    ratingBtnTextActive: {
        color: '#ffffff',
    },
    switchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 14,
        marginTop: 20,
        borderWidth: 1,
        borderColor: '#2a2a3e',
    },
    switchLabel: {
        color: '#ffffff',
        fontFamily: 'CinzelBold',
        fontSize: 13,
    },
    submitBtn: {
        backgroundColor: '#e50914',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 32,
    },
    submitBtnText: {
        color: '#ffffff',
        fontSize: 16,
        fontFamily: 'CinzelBold',
        letterSpacing: 3,
    },
});