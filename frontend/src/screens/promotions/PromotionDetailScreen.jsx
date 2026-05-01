import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import API from '../../services/api';

const PromotionDetailScreen = ({ route, navigation }) => {
  const { promotionId } = route.params;
  const [promotion, setPromotion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const fetchPromo = async () => {
        try {
          const res = await API.get(`/promotions/${promotionId}`);
          setPromotion(res.data.data);
        } catch (error) {
          console.error(error);
        } finally {
          setLoading(false);
        }
      };
      fetchPromo();
    }, [promotionId])
  );

  const copyToClipboard = async () => {
    if (promotion?.promoCode) {
      await Clipboard.setStringAsync(promotion.promoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) return <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#e50914" /></View>;
  if (!promotion) return <View style={styles.loadingContainer}><Text style={{color: '#fff'}}>Not found</Text></View>;

  const getDiscountText = () => {
    if (promotion.type === 'percentage') return `${promotion.discountValue}% off your total`;
    if (promotion.type === 'fixed') return `$${promotion.discountValue} off your total`;
    if (promotion.type === 'combo') return `Combo Deal`;
    return `Freebie Included`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Promotion Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.heroSection}>
          {promotion.bannerImage ? (
            <Image source={{ uri: promotion.bannerImage }} style={styles.heroImage} />
          ) : (
            <View style={styles.heroGradient}>
              <Ionicons name="pricetag" size={60} color="rgba(255,255,255,0.2)" />
            </View>
          )}
          <View style={styles.heroOverlay} />
        </View>

        <View style={styles.infoCard}>
          {promotion.badge && (
            <View style={[styles.badgePill, { backgroundColor: promotion.badgeColor || '#e50914' }]}>
              <Text style={styles.badgeText}>{promotion.badge}</Text>
            </View>
          )}
          <Text style={styles.title}>{promotion.title}</Text>
          <Text style={styles.description}>{promotion.description}</Text>
        </View>

        {promotion.promoCode && (
          <TouchableOpacity style={styles.promoCodeBox} onPress={copyToClipboard}>
            <Text style={styles.useCodeLabel}>USE CODE</Text>
            <Text style={styles.promoCodeBig}>{promotion.promoCode}</Text>
            <View style={styles.copyAction}>
              <Ionicons name={copied ? "checkmark" : "copy-outline"} size={16} color={copied ? "#4CAF50" : "#a0a0a0"} />
              <Text style={[styles.copyActionText, copied && { color: '#4CAF50' }]}>
                {copied ? 'COPIED!' : 'TAP TO COPY'}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Discount</Text>
            <Text style={styles.detailValue}>{getDiscountText()}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Valid From</Text>
            <Text style={styles.detailValue}>{formatDate(promotion.validFrom)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Valid Until</Text>
            <Text style={styles.detailValue}>{formatDate(promotion.validUntil)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Min Tickets</Text>
            <Text style={styles.detailValue}>{promotion.minTickets}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Applicable To</Text>
            <Text style={styles.detailValue} style={{ textTransform: 'capitalize', color: '#fff', fontFamily: 'CinzelBold' }}>{promotion.applicableTo}</Text>
          </View>
          {promotion.usageLimit !== null && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Times Used</Text>
              <Text style={styles.detailValue}>{promotion.usageCount} / {promotion.usageLimit}</Text>
            </View>
          )}
        </View>

        <View style={styles.termsCard}>
          <Text style={styles.termsHeader}>Terms & Conditions</Text>
          <Text style={styles.termItem}>• This promotion is valid for {promotion.applicableTo} shows only.</Text>
          <Text style={styles.termItem}>• Minimum {promotion.minTickets} ticket(s) required.</Text>
          <Text style={styles.termItem}>• Cannot be combined with other offers.</Text>
          <Text style={styles.termItem}>• Valid until {formatDate(promotion.validUntil)}.</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.applyBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.applyBtnText}>APPLY AT CHECKOUT</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a1a' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 16, backgroundColor: '#1a1a2e' },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#fff' },
  scrollContent: { paddingBottom: 100 },
  heroSection: { height: 200, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroGradient: { width: '100%', height: '100%', backgroundColor: '#e50914', justifyContent: 'center', alignItems: 'center' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  infoCard: { padding: 20, marginTop: -20, backgroundColor: '#0a0a1a', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  badgePill: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginBottom: 12 },
  badgeText: { fontFamily: 'CinzelBold', fontSize: 12, color: '#ffffff' },
  title: { fontFamily: 'CinzelBold', fontSize: 24, color: '#ffffff', marginBottom: 8 },
  description: { fontFamily: 'CinzelRegular', fontSize: 14, color: '#a0a0a0', lineHeight: 20 },
  promoCodeBox: { backgroundColor: '#1a1a2e', margin: 20, padding: 24, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  useCodeLabel: { fontFamily: 'CinzelBold', fontSize: 12, color: '#e50914', letterSpacing: 2, marginBottom: 8 },
  promoCodeBig: { fontFamily: 'CinzelBold', fontSize: 32, color: '#ffffff', letterSpacing: 4, marginBottom: 16 },
  copyAction: { flexDirection: 'row', alignItems: 'center' },
  copyActionText: { fontFamily: 'CinzelBold', fontSize: 12, color: '#a0a0a0', marginLeft: 6 },
  detailsCard: { backgroundColor: '#1a1a2e', marginHorizontal: 20, borderRadius: 16, padding: 20, marginBottom: 20 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  detailLabel: { fontFamily: 'CinzelRegular', fontSize: 14, color: '#a0a0a0' },
  detailValue: { fontFamily: 'CinzelBold', fontSize: 14, color: '#ffffff' },
  termsCard: { marginHorizontal: 20, marginBottom: 40 },
  termsHeader: { fontFamily: 'CinzelBold', fontSize: 16, color: '#ffffff', marginBottom: 12 },
  termItem: { fontFamily: 'CinzelRegular', fontSize: 13, color: '#a0a0a0', marginBottom: 6, lineHeight: 18 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: '#1a1a2e', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  applyBtn: { backgroundColor: '#e50914', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  applyBtnText: { fontFamily: 'CinzelBold', fontSize: 16, color: '#ffffff' }
});

export default PromotionDetailScreen;
