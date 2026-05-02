import { useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../services/api';

export default function AddHallScreen({ navigation }) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'Standard',
    capacity: '',
    pricePerSeat: '',
    projection: '',
    sound: '',
    features: '',
    amenities: '',
    bannerUrl: '',
  });

  const types = ['IMAX', 'Premium', 'Standard'];

  const updateForm = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.type || !form.capacity || !form.pricePerSeat) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        name: form.name,
        type: form.type,
        capacity: parseInt(form.capacity),
        pricePerSeat: parseFloat(form.pricePerSeat),
        projection: form.projection,
        sound: form.sound,
        features: form.features ? form.features.split(',').map(s => s.trim()).filter(Boolean) : [],
        amenities: form.amenities ? form.amenities.split(',').map(s => s.trim()).filter(Boolean) : [],
        bannerUrl: form.bannerUrl,
      };

      const response = await API.post('/halls', payload);
      if (response.data.success) {
        Alert.alert(
          'Success',
          'Hall added successfully!',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to add hall');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Hall</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.label}>Hall Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. IMAX Hall 1"
          placeholderTextColor="#a0a0a0"
          value={form.name}
          onChangeText={v => updateForm('name', v)}
        />

        <Text style={styles.label}>Type *</Text>
        <View style={styles.typeContainer}>
          {types.map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.typeBtn, form.type === t && styles.typeBtnActive]}
              onPress={() => updateForm('type', t)}
            >
              <Text style={[styles.typeBtnText, form.type === t && styles.typeBtnTextActive]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Capacity *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 180"
          placeholderTextColor="#a0a0a0"
          value={form.capacity}
          onChangeText={v => updateForm('capacity', v)}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Price Per Seat *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 12.50"
          placeholderTextColor="#a0a0a0"
          value={form.pricePerSeat}
          onChangeText={v => updateForm('pricePerSeat', v)}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Projection</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 4K Laser Projection"
          placeholderTextColor="#a0a0a0"
          value={form.projection}
          onChangeText={v => updateForm('projection', v)}
        />

        <Text style={styles.label}>Sound System</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Dolby Atmos"
          placeholderTextColor="#a0a0a0"
          value={form.sound}
          onChangeText={v => updateForm('sound', v)}
        />

        <Text style={styles.label}>Features (comma separated)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 4K Laser Projection, Dolby Atmos"
          placeholderTextColor="#a0a0a0"
          value={form.features}
          onChangeText={v => updateForm('features', v)}
        />

        <Text style={styles.label}>Amenities (comma separated)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Recliner Seats, Premium Sound"
          placeholderTextColor="#a0a0a0"
          value={form.amenities}
          onChangeText={v => updateForm('amenities', v)}
        />

        <Text style={styles.label}>Sponsored Banner URL</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. https://example.com/banner.jpg"
          placeholderTextColor="#a0a0a0"
          value={form.bannerUrl}
          onChangeText={v => updateForm('bannerUrl', v)}
        />

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>ADD HALL</Text>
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
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  typeBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2a2a3e',
    backgroundColor: '#1a1a2e',
  },
  typeBtnActive: {
    backgroundColor: '#e50914',
    borderColor: '#e50914',
  },
  typeBtnText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelBold',
    fontSize: 12,
  },
  typeBtnTextActive: {
    color: '#ffffff',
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
