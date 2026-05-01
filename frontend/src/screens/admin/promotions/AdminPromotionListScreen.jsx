import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl, ActivityIndicator, ScrollView, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../../services/api';

const AdminPromotionListScreen = ({ navigation }) => {
  const [promotions, setPromotions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');

  const fetchData = async () => {
    try {
      const [promoRes, statsRes] = await Promise.all([
        API.get('/promotions'),
        API.get('/promotions/stats')
      ]);
      setPromotions(promoRes.data.data);
      setStats(statsRes.data.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, []);

  const handleToggle = async (id, currentStatus) => {
    try {
      await API.put(`/promotions/${id}/toggle`);
      setPromotions(promotions.map(p => p._id === id ? { ...p, isActive: !currentStatus } : p));
      // update stats as well in background
      API.get('/promotions/stats').then(res => setStats(res.data.data));
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle promotion status');
    }
  };

  const handleFeatureToggle = async (id, currentFeatured) => {
    try {
      await API.put(`/promotions/${id}`, { isFeatured: !currentFeatured });
      setPromotions(promotions.map(p => p._id === id ? { ...p, isFeatured: !currentFeatured } : p));
      API.get('/promotions/stats').then(res => setStats(res.data.data));
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle feature status');
    }
  };

  const handleDelete = (id, usageCount) => {
    if (usageCount > 0) {
      return Alert.alert('Cannot Delete', 'This promotion has already been used and cannot be deleted.');
    }

    Alert.alert('Delete Promotion', 'Are you sure you want to delete this promotion?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await API.delete(`/promotions/${id}`);
          setPromotions(promotions.filter(p => p._id !== id));
          API.get('/promotions/stats').then(res => setStats(res.data.data));
        } catch (error) {
          Alert.alert('Error', error.response?.data?.message || 'Failed to delete promotion');
        }
      }}
    ]);
  };

  const filteredPromotions = promotions.filter(p => {
    if (filter === 'All') return true;
    if (filter === 'Active') return p.isActive;
    if (filter === 'Inactive') return !p.isActive;
    if (filter === 'Expired') return new Date(p.validUntil) < new Date();
    if (filter === 'Featured') return p.isFeatured;
    return true;
  });

  const getDiscountText = (promo) => {
    if (promo.type === 'percentage') return `${promo.discountValue}% OFF`;
    if (promo.type === 'fixed') return `$${promo.discountValue} OFF`;
    if (promo.type === 'combo') return `COMBO`;
    return `FREEBIE`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e50914" />
      </View>
    );
  }

  const renderItem = ({ item }) => {
    const isExpired = new Date(item.validUntil) < new Date();
    
    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.title}>{item.title}</Text>
          <Switch
            value={item.isActive}
            onValueChange={() => handleToggle(item._id, item.isActive)}
            trackColor={{ false: '#3a3a4e', true: '#4CAF50' }}
            thumbColor={'#fff'}
          />
        </View>

        <View style={styles.middleRow}>
          <Text style={styles.promoCode}>{item.promoCode || 'N/A'}</Text>
          {item.badge && (
            <View style={[styles.badgePill, { backgroundColor: item.badgeColor || '#e50914' }]}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          )}
          <Text style={styles.typeLabel}>{item.type.toUpperCase()}</Text>
        </View>

        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar" size={14} color={isExpired ? '#e50914' : '#a0a0a0'} />
            <Text style={[styles.detailText, isExpired && { color: '#e50914' }]}>
              {new Date(item.validUntil).toLocaleDateString()}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="people" size={14} color="#a0a0a0" />
            <Text style={styles.detailText}>
              Usage: {item.usageCount}/{item.usageLimit === null ? '∞' : item.usageLimit}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="pricetag" size={14} color="#a0a0a0" />
            <Text style={styles.detailText}>{getDiscountText(item)}</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('AdminEditPromotion', { promotionId: item._id })}>
              <Ionicons name="pencil" size={20} color="#a0a0a0" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item._id, item.usageCount)}>
              <Ionicons name="trash" size={20} color="#e50914" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.featureBtn} onPress={() => handleFeatureToggle(item._id, item.isFeatured)}>
            <Ionicons name={item.isFeatured ? "star" : "star-outline"} size={24} color={item.isFeatured ? "#FFC107" : "#a0a0a0"} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Promotion Management</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AdminAddPromotion')}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={[styles.statCard, { borderBottomColor: '#a0a0a0' }]}>
            <Text style={styles.statValue}>{stats?.totalPromotions || 0}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={[styles.statCard, { borderBottomColor: '#4CAF50' }]}>
            <Text style={[styles.statValue, { color: '#4CAF50' }]}>{stats?.activePromotions || 0}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={[styles.statCard, { borderBottomColor: '#e50914' }]}>
            <Text style={[styles.statValue, { color: '#e50914' }]}>{stats?.expiredPromotions || 0}</Text>
            <Text style={styles.statLabel}>Expired</Text>
          </View>
          <View style={[styles.statCard, { borderBottomColor: '#FFC107' }]}>
            <Text style={[styles.statValue, { color: '#FFC107' }]}>{stats?.featuredCount || 0}</Text>
            <Text style={styles.statLabel}>Featured</Text>
          </View>
          <View style={[styles.statCard, { borderBottomColor: '#378ADD' }]}>
            <Text style={[styles.statValue, { color: '#378ADD' }]}>{stats?.totalUsages || 0}</Text>
            <Text style={styles.statLabel}>Total Uses</Text>
          </View>
        </ScrollView>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {['All', 'Active', 'Inactive', 'Expired', 'Featured'].map(f => (
            <TouchableOpacity 
              key={f} 
              style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredPromotions}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e50914" />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No promotions created yet</Text>
            <TouchableOpacity style={styles.emptyAddBtn} onPress={() => navigation.navigate('AdminAddPromotion')}>
              <Text style={styles.emptyAddBtnText}>Add Promotion</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a1a' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 16, backgroundColor: '#1a1a2e' },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: 'CinzelBold', fontSize: 18, color: '#fff' },
  addBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#e50914', justifyContent: 'center', alignItems: 'center' },
  statsContainer: { paddingVertical: 16, backgroundColor: '#1a1a2e', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  statCard: { width: 80, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, paddingBottom: 8, marginHorizontal: 8 },
  statValue: { fontFamily: 'CinzelBold', fontSize: 20, color: '#fff' },
  statLabel: { fontFamily: 'CinzelRegular', fontSize: 11, color: '#a0a0a0', marginTop: 4 },
  filterContainer: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  filterBtn: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, marginHorizontal: 8, backgroundColor: '#1a1a2e', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  filterBtnActive: { backgroundColor: '#e50914', borderColor: '#e50914' },
  filterText: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0' },
  filterTextActive: { color: '#fff', fontFamily: 'CinzelBold' },
  listContent: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontFamily: 'CinzelBold', fontSize: 16, color: '#fff', flex: 1, marginRight: 8 },
  middleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  promoCode: { fontFamily: 'Courier', fontSize: 14, color: '#a0a0a0', backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginRight: 8 },
  badgePill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginRight: 8 },
  badgeText: { fontFamily: 'CinzelBold', fontSize: 10, color: '#fff' },
  typeLabel: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0' },
  detailsRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)', paddingVertical: 12, marginBottom: 12 },
  detailItem: { flexDirection: 'row', alignItems: 'center' },
  detailText: { fontFamily: 'CinzelRegular', fontSize: 12, color: '#a0a0a0', marginLeft: 4 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actionBtn: { padding: 8, marginRight: 8 },
  featureBtn: { padding: 8 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyText: { fontFamily: 'CinzelRegular', fontSize: 16, color: '#a0a0a0', marginBottom: 16 },
  emptyAddBtn: { backgroundColor: '#e50914', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  emptyAddBtnText: { fontFamily: 'CinzelBold', fontSize: 14, color: '#fff' }
});

export default AdminPromotionListScreen;
