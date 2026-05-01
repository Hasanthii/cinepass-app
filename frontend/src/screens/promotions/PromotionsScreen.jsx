import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import API from '../../services/api';

const PromotionsScreen = ({ navigation }) => {
  const [featuredPromos, setFeaturedPromos] = useState([]);
  const [allPromos, setAllPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  const fetchPromotions = async () => {
    try {
      const [featuredRes, allRes] = await Promise.all([
        API.get('/promotions/featured'),
        API.get('/promotions')
      ]);
      setFeaturedPromos(featuredRes.data.data);
      setAllPromos(allRes.data.data.filter(p => !p.isFeatured));
    } catch (error) {
      console.error('Error fetching promotions:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPromotions();
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPromotions();
  }, []);

  const copyToClipboard = async (code) => {
    await Clipboard.setStringAsync(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const renderIcon = (type) => {
    switch(type) {
      case 'percentage':
      case 'fixed':
        return { icon: 'pricetag', color: '#e50914' };
      case 'combo':
        return { icon: 'gift', color: '#4CAF50' };
      case 'freebie':
        return { icon: 'ticket', color: '#FFC107' };
      default:
        return { icon: 'star', color: '#e50914' };
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e50914" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e50914" />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Promotions</Text>
            <Text style={styles.subtitle}>Save more on your tickets</Text>
          </View>
          <View style={styles.iconCircle}>
            <Ionicons name="pricetag-outline" size={24} color="#e50914" />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Featured Deals</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.featuredScroll}>
          {featuredPromos.length > 0 ? featuredPromos.map((promo) => (
            <TouchableOpacity
              key={promo._id}
              style={styles.featuredCard}
              onPress={() => navigation.navigate('PromotionDetail', { promotionId: promo._id })}
            >
              {promo.bannerImage ? (
                <Image source={{ uri: promo.bannerImage }} style={StyleSheet.absoluteFillObject} />
              ) : (
                <View style={[StyleSheet.absoluteFillObject, styles.placeholderBg]} />
              )}
              <View style={styles.overlay} />
              
              {promo.badge && (
                <View style={[styles.badgePill, { backgroundColor: promo.badgeColor || '#e50914' }]}>
                  <Text style={styles.badgeText}>{promo.badge}</Text>
                </View>
              )}
              
              <View style={styles.featuredTextContainer}>
                <Text style={styles.featuredTitle}>{promo.title}</Text>
                <Text style={styles.featuredDesc} numberOfLines={1}>{promo.description}</Text>
              </View>
            </TouchableOpacity>
          )) : (
            <View style={[styles.featuredCard, styles.placeholderCard]}>
              <Text style={styles.placeholderText}>No featured deals right now</Text>
            </View>
          )}
        </ScrollView>

        <Text style={styles.sectionTitle}>Promo Codes</Text>
        <View style={styles.promoList}>
          {allPromos.length > 0 ? allPromos.map((promo) => {
            const typeInfo = renderIcon(promo.type);
            const isExpired = new Date(promo.validUntil) < new Date();
            return (
              <TouchableOpacity
                key={promo._id}
                style={styles.promoCard}
                onPress={() => navigation.navigate('PromotionDetail', { promotionId: promo._id })}
              >
                <View style={styles.promoTopRow}>
                  <View style={styles.promoLeft}>
                    <View style={[styles.typeIconCircle, { backgroundColor: typeInfo.color }]}>
                      <Ionicons name={typeInfo.icon} size={20} color="#fff" />
                    </View>
                    <View style={styles.promoTextCol}>
                      <Text style={styles.promoTitle}>{promo.title}</Text>
                      <Text style={styles.promoDesc} numberOfLines={2}>{promo.description}</Text>
                    </View>
                  </View>
                  {promo.badge && (
                    <View style={[styles.badgePill, { backgroundColor: promo.badgeColor || '#e50914' }]}>
                      <Text style={styles.badgeText}>{promo.badge}</Text>
                    </View>
                  )}
                </View>

                {promo.promoCode && (
                  <View style={styles.promoCodeRow}>
                    <Text style={styles.promoCodeText}>{promo.promoCode}</Text>
                    <TouchableOpacity style={styles.copyBtn} onPress={() => copyToClipboard(promo.promoCode)}>
                      <Ionicons name={copiedCode === promo.promoCode ? "checkmark" : "copy-outline"} size={16} color={copiedCode === promo.promoCode ? "#4CAF50" : "#a0a0a0"} />
                      <Text style={[styles.copyBtnText, copiedCode === promo.promoCode && { color: '#4CAF50' }]}>
                        {copiedCode === promo.promoCode ? 'Copied!' : 'Copy'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.validityRow}>
                  <Ionicons name="calendar-outline" size={12} color={isExpired ? '#e50914' : '#a0a0a0'} />
                  <Text style={[styles.validityText, isExpired && { color: '#e50914' }]}>
                    {isExpired ? 'Expired' : `Valid until ${new Date(promo.validUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
                  </Text>
                </View>

                {promo.usageLimit !== null && (
                  <View style={styles.usageContainer}>
                    <View style={styles.usageBarBg}>
                      <View style={[styles.usageBarFill, { width: `${(promo.usageCount / promo.usageLimit) * 100}%` }]} />
                    </View>
                    <Text style={styles.usageText}>{promo.usageLimit - promo.usageCount} of {promo.usageLimit} uses remaining</Text>
                  </View>
                )}
              </TouchableOpacity>
            )
          }) : (
            <View style={styles.emptyState}>
              <Ionicons name="pricetag-outline" size={60} color="#a0a0a0" />
              <Text style={styles.emptyTitle}>No promo codes available</Text>
              <Text style={styles.emptySub}>Check back later for deals!</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a1a' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, marginTop: 40 },
  title: { fontFamily: 'CinzelBold', fontSize: 28, color: '#ffffff' },
  subtitle: { fontFamily: 'CinzelRegular', fontSize: 14, color: '#a0a0a0', marginTop: 4 },
  iconCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(229,9,20,0.1)', justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#ffffff', marginBottom: 16, marginTop: 8 },
  featuredScroll: { marginBottom: 24 },
  featuredCard: { width: 280, height: 160, borderRadius: 16, marginRight: 12, overflow: 'hidden', backgroundColor: '#1a1a2e' },
  placeholderBg: { backgroundColor: '#1a1a2e' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)' },
  badgePill: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: 'CinzelBold', fontSize: 11, color: '#ffffff' },
  featuredTextContainer: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  featuredTitle: { fontFamily: 'CinzelBold', fontSize: 16, color: '#ffffff', marginBottom: 4 },
  featuredDesc: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0' },
  placeholderCard: { justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  placeholderText: { fontFamily: 'CinzelRegular', color: '#a0a0a0' },
  promoList: { gap: 16 },
  promoCard: { backgroundColor: '#1a1a2e', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 16, padding: 16 },
  promoTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  promoLeft: { flexDirection: 'row', flex: 1, marginRight: 12 },
  typeIconCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  promoTextCol: { flex: 1 },
  promoTitle: { fontFamily: 'CinzelBold', fontSize: 15, color: '#ffffff', marginBottom: 4 },
  promoDesc: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0' },
  promoCodeRow: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  promoCodeText: { fontFamily: 'CinzelBold', fontSize: 14, color: '#ffffff', letterSpacing: 1 },
  copyBtn: { flexDirection: 'row', alignItems: 'center' },
  copyBtnText: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginLeft: 4 },
  validityRow: { flexDirection: 'row', alignItems: 'center' },
  validityText: { fontFamily: 'CinzelRegular', fontSize: 11, color: '#a0a0a0', marginLeft: 4 },
  usageContainer: { marginTop: 12 },
  usageBarBg: { height: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 2, marginBottom: 4 },
  usageBarFill: { height: 4, backgroundColor: '#e50914', borderRadius: 2 },
  usageText: { fontFamily: 'CinzelRegular', fontSize: 10, color: '#a0a0a0' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyTitle: { fontFamily: 'CinzelBold', fontSize: 16, color: '#ffffff', marginTop: 16 },
  emptySub: { fontFamily: 'CinzelRegular', fontSize: 14, color: '#a0a0a0', marginTop: 8 }
});

export default PromotionsScreen;
