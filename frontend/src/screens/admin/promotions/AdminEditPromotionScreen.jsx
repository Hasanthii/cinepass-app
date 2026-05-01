import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Switch, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../../services/api';

const AdminEditPromotionScreen = ({ route, navigation }) => {
  const { promotionId } = route.params;
  const [loading, setLoading] = useState(true);
  const [originalUsage, setOriginalUsage] = useState(0);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'percentage',
    discountValue: '',
    promoCode: '',
    applicableTo: 'all',
    minTickets: '1',
    usageLimit: '',
    isFeatured: false,
    bannerImage: '',
    badge: '',
    badgeColor: '#e50914',
    validFrom: '',
    validUntil: '',
    maxDiscount: ''
  });

  useEffect(() => {
    const fetchPromo = async () => {
      try {
        const res = await API.get(`/promotions/${promotionId}`);
        const data = res.data.data;
        setOriginalUsage(data.usageCount);
        setFormData({
          title: data.title || '',
          description: data.description || '',
          type: data.type || 'percentage',
          discountValue: data.discountValue ? data.discountValue.toString() : '',
          promoCode: data.promoCode || '',
          applicableTo: data.applicableTo || 'all',
          minTickets: data.minTickets ? data.minTickets.toString() : '1',
          usageLimit: data.usageLimit ? data.usageLimit.toString() : '',
          isFeatured: data.isFeatured || false,
          bannerImage: data.bannerImage || '',
          badge: data.badge || '',
          badgeColor: data.badgeColor || '#e50914',
          validFrom: data.validFrom ? data.validFrom.split('T')[0] : '',
          validUntil: data.validUntil ? data.validUntil.split('T')[0] : '',
          maxDiscount: data.maxDiscount ? data.maxDiscount.toString() : ''
        });
      } catch (error) {
        Alert.alert('Error', 'Failed to load promotion');
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    };
    fetchPromo();
  }, [promotionId]);

  const handleUpdate = async () => {
    if (!formData.title || !formData.description || !formData.validUntil || (formData.type !== 'combo' && formData.type !== 'freebie' && !formData.discountValue)) {
      return Alert.alert('Error', 'Please fill in all required fields');
    }

    try {
      const payload = {
        ...formData,
        discountValue: Number(formData.discountValue) || 0,
        minTickets: Number(formData.minTickets) || 1,
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : null,
        maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : null
      };

      await API.put(`/promotions/${promotionId}`, payload);
      Alert.alert('Success', 'Promotion updated!', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update promotion');
    }
  };

  const typeOptions = [
    { id: 'percentage', icon: 'pie-chart', label: 'Percentage Off' },
    { id: 'fixed', icon: 'cash', label: 'Fixed Amount Off' },
    { id: 'combo', icon: 'fast-food', label: 'Combo Deal' },
    { id: 'freebie', icon: 'gift', label: 'Freebie' }
  ];

  const applicabilityOptions = ['all', 'imax', 'premium', 'standard', 'first_show'];
  const colors = ['#e50914', '#4CAF50', '#FFC107', '#378ADD', '#7F77DD', '#1D9E75'];

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#e50914" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Promotion</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.statsCard}>
          <Text style={styles.statsText}>Used {originalUsage} times | {formData.usageLimit ? (Number(formData.usageLimit) - originalUsage) : '∞'} remaining</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>BASIC INFO</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. IMAX Experience"
            placeholderTextColor="#a0a0a0"
            value={formData.title}
            onChangeText={(text) => setFormData({ ...formData, title: text })}
          />
          <TextInput
            style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
            placeholder="e.g. Get $5 off on all IMAX shows"
            placeholderTextColor="#a0a0a0"
            multiline
            value={formData.description}
            onChangeText={(text) => setFormData({ ...formData, description: text })}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PROMOTION TYPE</Text>
          <View style={styles.typeGrid}>
            {typeOptions.map(opt => (
              <TouchableOpacity
                key={opt.id}
                style={[styles.typeBtn, formData.type === opt.id && styles.typeBtnActive]}
                onPress={() => setFormData({ ...formData, type: opt.id })}
              >
                <Ionicons name={opt.icon} size={24} color={formData.type === opt.id ? '#e50914' : '#a0a0a0'} />
                <Text style={[styles.typeLabel, formData.type === opt.id && styles.typeLabelActive]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {(formData.type === 'percentage' || formData.type === 'fixed') && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>DISCOUNT VALUE</Text>
            <Text style={styles.inputLabel}>
              {formData.type === 'percentage' ? 'Discount Percentage (%)' : 'Discount Amount ($)'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              placeholderTextColor="#a0a0a0"
              keyboardType="numeric"
              value={formData.discountValue}
              onChangeText={(text) => setFormData({ ...formData, discountValue: text })}
            />
            {formData.type === 'percentage' && (
              <Text style={styles.helperText}>Enter value between 1-100</Text>
            )}
            {formData.type === 'percentage' && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.inputLabel}>Maximum discount cap (optional, for % type)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 10"
                  placeholderTextColor="#a0a0a0"
                  keyboardType="numeric"
                  value={formData.maxDiscount}
                  onChangeText={(text) => setFormData({ ...formData, maxDiscount: text })}
                />
              </View>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PROMO CODE</Text>
          <TextInput
            style={[styles.input, originalUsage > 0 && { opacity: 0.6 }]}
            placeholder="e.g. SUMMER20"
            placeholderTextColor="#a0a0a0"
            autoCapitalize="characters"
            value={formData.promoCode}
            onChangeText={(text) => setFormData({ ...formData, promoCode: text.toUpperCase() })}
            editable={originalUsage === 0}
          />
          {originalUsage > 0 && (
            <Text style={styles.helperText}>Code cannot be changed (already used {originalUsage} times)</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>APPLICABILITY</Text>
          <Text style={styles.inputLabel}>Applies To</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {applicabilityOptions.map(opt => (
              <TouchableOpacity
                key={opt}
                style={[styles.appBtn, formData.applicableTo === opt && styles.appBtnActive]}
                onPress={() => setFormData({ ...formData, applicableTo: opt })}
              >
                <Text style={[styles.appText, formData.applicableTo === opt && styles.appTextActive]}>
                  {opt.replace('_', ' ').toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>USAGE LIMITS</Text>
          <Text style={styles.inputLabel}>Minimum Tickets</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={formData.minTickets}
            onChangeText={(text) => setFormData({ ...formData, minTickets: text })}
          />
          <Text style={styles.inputLabel}>Usage Limit</Text>
          <TextInput
            style={styles.input}
            placeholder="Leave empty for unlimited"
            placeholderTextColor="#a0a0a0"
            keyboardType="numeric"
            value={formData.usageLimit}
            onChangeText={(text) => setFormData({ ...formData, usageLimit: text })}
          />
          <Text style={styles.helperText}>Total times this code can be used</Text>
        </View>

        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>FEATURED DEAL</Text>
            <Switch
              value={formData.isFeatured}
              onValueChange={(val) => setFormData({ ...formData, isFeatured: val })}
              trackColor={{ false: '#3a3a4e', true: '#4CAF50' }}
              thumbColor={'#fff'}
            />
          </View>
          <Text style={styles.inputLabel}>Feature this promotion</Text>

          {formData.isFeatured && (
            <View style={{ marginTop: 12 }}>
              <Text style={styles.inputLabel}>Banner Image URL</Text>
              <TextInput
                style={styles.input}
                placeholder="https://... image URL"
                placeholderTextColor="#a0a0a0"
                value={formData.bannerImage}
                onChangeText={(text) => setFormData({ ...formData, bannerImage: text })}
              />
            </View>
          )}

          <Text style={[styles.inputLabel, { marginTop: 12 }]}>Badge Text</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Limited Time, New, 40% OFF"
            placeholderTextColor="#a0a0a0"
            value={formData.badge}
            onChangeText={(text) => setFormData({ ...formData, badge: text })}
          />

          <Text style={styles.inputLabel}>Badge Color</Text>
          <View style={styles.colorRow}>
            {colors.map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.colorCircle, { backgroundColor: c }, formData.badgeColor === c && styles.colorCircleActive]}
                onPress={() => setFormData({ ...formData, badgeColor: c })}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>VALIDITY PERIOD</Text>
          <Text style={styles.inputLabel}>Valid From</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#a0a0a0"
            value={formData.validFrom}
            onChangeText={(text) => setFormData({ ...formData, validFrom: text })}
          />
          <Text style={styles.inputLabel}>Valid Until</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#a0a0a0"
            value={formData.validUntil}
            onChangeText={(text) => setFormData({ ...formData, validUntil: text })}
          />
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleUpdate}>
          <Text style={styles.submitBtnText}>UPDATE PROMOTION</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 16, backgroundColor: '#1a1a2e' },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#fff' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  statsCard: { backgroundColor: 'rgba(55,138,221,0.1)', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#378ADD', alignItems: 'center' },
  statsText: { fontFamily: 'CinzelBold', color: '#378ADD', fontSize: 14 },
  section: { backgroundColor: '#1a1a2e', padding: 16, borderRadius: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  sectionTitle: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff', marginBottom: 16, letterSpacing: 1 },
  inputLabel: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginBottom: 8 },
  input: { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 16, height: 50, color: '#fff', fontFamily: 'CinzelRegular', marginBottom: 16 },
  helperText: { fontFamily: 'CinzelRegular', fontSize: 10, color: '#a0a0a0', marginTop: -12, marginBottom: 16 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  typeBtn: { width: '48%', backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: 'transparent' },
  typeBtnActive: { borderColor: '#e50914', backgroundColor: 'rgba(229,9,20,0.1)' },
  typeLabel: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginTop: 8, textAlign: 'center' },
  typeLabelActive: { color: '#e50914', fontFamily: 'CinzelBold' },
  appBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', marginRight: 8 },
  appBtnActive: { backgroundColor: '#e50914' },
  appText: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0' },
  appTextActive: { color: '#fff', fontFamily: 'CinzelBold' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  colorCircle: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent' },
  colorCircleActive: { borderColor: '#fff' },
  submitBtn: { backgroundColor: '#e50914', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 16 },
  submitBtnText: { fontFamily: 'CinzelBold', fontSize: 16, color: '#ffffff' }
});

export default AdminEditPromotionScreen;
