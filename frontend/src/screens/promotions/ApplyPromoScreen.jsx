import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../../services/api';

const ApplyPromoScreen = ({ route, navigation }) => {
  const { currentTotal, ticketCount, onPromoApplied } = route.params || { currentTotal: 0, ticketCount: 1 };
  const [promoCode, setPromoCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [availablePromos, setAvailablePromos] = useState([]);
  const [validationResult, setValidationResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    fetchAvailablePromos();
  }, []);

  const fetchAvailablePromos = async () => {
    try {
      const res = await API.get('/promotions');
      setAvailablePromos(res.data.data);
    } catch (err) {
      console.log(err);
    }
  };

  const handleValidate = async () => {
    if (!promoCode.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setValidationResult(null);

    try {
      const userStr = await AsyncStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;
      
      const res = await API.post('/promotions/validate', {
        promoCode,
        userId: user ? user._id : null,
        ticketCount,
        totalAmount: currentTotal
      });
      
      setValidationResult(res.data.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to validate promo code');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (validationResult && onPromoApplied) {
      onPromoApplied({
        promoCode: validationResult.promotion.promoCode,
        discountAmount: validationResult.discountAmount,
        finalAmount: validationResult.finalAmount
      });
      navigation.goBack();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Apply Promo Code</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.inputSection}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="ENTER PROMO CODE"
              placeholderTextColor="#a0a0a0"
              value={promoCode}
              onChangeText={(text) => setPromoCode(text.toUpperCase())}
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.applyBtn} onPress={handleValidate} disabled={loading}>
              {loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.applyBtnText}>APPLY</Text>}
            </TouchableOpacity>
          </View>
        </View>

        {errorMsg && (
          <Text style={styles.errorText}>{errorMsg}</Text>
        )}

        {validationResult && (
          <View style={styles.successCard}>
            <View style={styles.successHeader}>
              <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              <Text style={styles.successTitle}>Promo Applied!</Text>
            </View>
            <Text style={styles.promoTitle}>{validationResult.promotion.title}</Text>
            <Text style={styles.promoDesc}>{validationResult.promotion.description}</Text>
            <View style={styles.savingsRow}>
              <Text style={styles.savingsLabel}>You save:</Text>
              <Text style={styles.savingsAmount}>${validationResult.discountAmount.toFixed(2)}</Text>
            </View>
            <View style={styles.savingsRow}>
              <Text style={styles.newTotalLabel}>New total:</Text>
              <Text style={styles.newTotalAmount}>${validationResult.finalAmount.toFixed(2)}</Text>
            </View>
          </View>
        )}

        <View style={styles.availableSection}>
          <Text style={styles.sectionTitle}>Available Codes</Text>
          {availablePromos.length > 0 ? availablePromos.map(promo => (
            <TouchableOpacity 
              key={promo._id} 
              style={styles.availableCard}
              onPress={() => setPromoCode(promo.promoCode)}
            >
              <View style={styles.availableLeft}>
                <Ionicons name="pricetag" size={20} color={promo.badgeColor || '#e50914'} />
                <View style={styles.availableTextContainer}>
                  <Text style={styles.availableTitle}>{promo.title}</Text>
                  <Text style={styles.availableCode}>{promo.promoCode}</Text>
                </View>
              </View>
              <Ionicons name="add-circle-outline" size={24} color="#a0a0a0" />
            </TouchableOpacity>
          )) : (
            <Text style={{color: '#a0a0a0', fontFamily: 'CinzelRegular'}}>No available codes right now.</Text>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity 
          style={[styles.confirmBtn, !validationResult && styles.confirmBtnDisabled]} 
          disabled={!validationResult}
          onPress={handleConfirm}
        >
          <Text style={styles.confirmBtnText}>CONFIRM & USE CODE</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 16, backgroundColor: '#1a1a2e' },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#fff' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  inputSection: { marginBottom: 16 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#1a1a2e', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 16, height: 50, color: '#fff', fontFamily: 'CinzelBold', marginRight: 12 },
  applyBtn: { backgroundColor: '#e50914', height: 50, paddingHorizontal: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  applyBtnText: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff' },
  errorText: { fontFamily: 'CinzelRegular', color: '#e50914', marginBottom: 16 },
  successCard: { borderWidth: 1, borderColor: '#4CAF50', backgroundColor: 'rgba(76, 175, 80, 0.1)', borderRadius: 16, padding: 16, marginBottom: 24 },
  successHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  successTitle: { fontFamily: 'CinzelBold', fontSize: 16, color: '#4CAF50', marginLeft: 8 },
  promoTitle: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff', marginBottom: 4 },
  promoDesc: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginBottom: 12 },
  savingsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  savingsLabel: { fontFamily: 'CinzelRegular', fontSize: 14, color: '#fff' },
  savingsAmount: { fontFamily: 'CinzelBold', fontSize: 14, color: '#4CAF50' },
  newTotalLabel: { fontFamily: 'CinzelRegular', fontSize: 16, color: '#fff' },
  newTotalAmount: { fontFamily: 'CinzelBold', fontSize: 16, color: '#fff' },
  availableSection: { marginTop: 16 },
  sectionTitle: { fontFamily: 'CinzelBold', fontSize: 16, color: '#fff', marginBottom: 16 },
  availableCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#1a1a2e', padding: 16, borderRadius: 12, marginBottom: 12 },
  availableLeft: { flexDirection: 'row', alignItems: 'center' },
  availableTextContainer: { marginLeft: 12 },
  availableTitle: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff', marginBottom: 4 },
  availableCode: { fontFamily: 'CinzelBold', fontSize: 12, color: '#a0a0a0', letterSpacing: 1 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: '#1a1a2e', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  confirmBtn: { backgroundColor: '#e50914', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  confirmBtnDisabled: { backgroundColor: '#a0a0a0', opacity: 0.5 },
  confirmBtnText: { fontFamily: 'CinzelBold', fontSize: 16, color: '#ffffff' }
});

export default ApplyPromoScreen;
