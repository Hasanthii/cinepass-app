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
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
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

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];

      // ── Validate file type (.jpg / .jpeg / .png only) ──────────────────────
      const ext = asset.uri.split('.').pop().toLowerCase();
      if (!['jpg', 'jpeg', 'png'].includes(ext)) {
        Alert.alert('Invalid File Type', 'Only JPG and PNG images are allowed.');
        return;
      }

      // ── Validate file size (max 5 MB) ──────────────────────────────────────
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please select an image smaller than 5 MB.');
        return;
      }

      updateForm('bannerUrl', `data:image/jpeg;base64,${asset.base64}`);
    }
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

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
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

          <Text style={styles.label}>Sponsored Banner Image</Text>
          {form.bannerUrl ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: form.bannerUrl }} style={styles.imagePreview} resizeMode="cover" />
              <TouchableOpacity style={styles.changeImageBtn} onPress={pickImage} activeOpacity={0.8}>
                <Ionicons name="camera-outline" size={18} color="#fff" />
                <Text style={styles.changeImageText}>Change Image</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.removeImageBtn} onPress={() => updateForm('bannerUrl', '')} activeOpacity={0.8}>
                <Ionicons name="trash-outline" size={18} color="#ff4444" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.uploadBtn} onPress={pickImage} activeOpacity={0.8}>
              <Ionicons name="image-outline" size={32} color="#a0a0a0" />
              <Text style={styles.uploadBtnText}>Upload Banner Image</Text>
            </TouchableOpacity>
          )}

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
      </KeyboardAvoidingView>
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
  uploadBtn: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a3e',
    borderStyle: 'dashed',
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  uploadBtnText: {
    color: '#a0a0a0',
    fontFamily: 'CinzelRegular',
    fontSize: 12,
  },
  imagePreviewContainer: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  changeImageBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  changeImageText: {
    color: '#fff',
    fontSize: 10,
    fontFamily: 'CinzelBold',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
