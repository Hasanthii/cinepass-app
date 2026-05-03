import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  background: '#0a0a1a',
  card: '#1a1a2e',
  border: 'rgba(255,255,255,0.1)',
  text: '#ffffff',
  muted: '#a0a0a0',
  primary: '#e50914',
  selected: '#FFC107',
  booked: '#e50914',
  blocked: '#607d8b',
  available: '#4CAF50',
};

function getSeatColor(status, isSelected) {
  if (status === 'blocked') return COLORS.blocked;
  if (status === 'booked') return COLORS.booked;
  if (isSelected) return COLORS.selected;
  return COLORS.available;
}

export default function SeatGrid({ seats, onSeatPress, onRowPress, selectedSeats, isAdmin }) {
  const selectedSet = useMemo(() => {
    const s = new Set();
    (selectedSeats || []).forEach((x) => {
      if (x?._id) s.add(String(x._id));
    });
    return s;
  }, [selectedSeats]);

  const rows = Array.isArray(seats) ? seats : [];

  return (
    <View style={styles.wrapper}>
      <View style={styles.screenWrap}>
        <Text style={styles.screenText}>SCREEN</Text>
        <View style={styles.screenLine} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridInner}
        >
          {rows.map((rowObj) => {
            const rowLabel = rowObj?.row ?? '';
            const rowSeats = Array.isArray(rowObj?.seats) ? rowObj.seats : [];
            return (
              <View key={rowLabel} style={styles.row}>
                <TouchableOpacity 
                  disabled={!isAdmin} 
                  onPress={() => isAdmin && onRowPress && onRowPress(rowLabel)}
                >
                  <Text style={[styles.rowLabel, isAdmin && { textDecorationLine: 'underline', color: COLORS.selected }]}>{rowLabel}</Text>
                </TouchableOpacity>
                <View style={styles.rowSeats}>
                  {rowSeats.map((seat) => {
                    const isSelected = selectedSet.has(String(seat._id));
                    const disabled = !onSeatPress || (!isAdmin && (seat.status === 'booked' || seat.status === 'blocked'));
                    const bg = getSeatColor(seat.status, isSelected);

                    return (
                      <TouchableOpacity
                        key={seat._id}
                        activeOpacity={0.85}
                        disabled={disabled}
                        onPress={() => onSeatPress && onSeatPress(seat)}
                        style={[
                          styles.seatBtn,
                          { backgroundColor: bg, opacity: disabled && seat.status === 'booked' ? 0.95 : 1 },
                        ]}
                      >
                        {isAdmin ? (
                          <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>
                            {seat.seatCode || `${rowLabel}${seat.seatNumber}`}
                          </Text>
                        ) : (
                          <Ionicons name="bed-outline" size={18} color="#fff" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  screenWrap: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  screenText: {
    color: COLORS.muted,
    fontFamily: 'CinzelBold',
    fontSize: 12,
    letterSpacing: 3,
  },
  screenLine: {
    marginTop: 8,
    height: 2,
    width: 200,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  gridInner: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rowLabel: {
    width: 24,
    textAlign: 'center',
    color: COLORS.muted,
    fontFamily: 'CinzelBold',
    fontSize: 12,
  },
  rowSeats: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 6,
    paddingLeft: 8,
  },
  seatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});

