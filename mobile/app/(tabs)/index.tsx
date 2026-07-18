import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '../../src/theme';
import { api } from '../../src/api';
import { showAlert } from '../../src/alert';
import { startLocationTracking } from '../../src/location';
import type { NearbyUser } from '../../src/types';

export default function DiscoverScreen() {
  const [users, setUsers] = useState<NearbyUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [available, setAvailable] = useState(true);

  const loadNearby = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getNearby();
      setUsers(res.users);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    startLocationTracking().catch(() => {});
    loadNearby();
    const interval = setInterval(loadNearby, 30000);
    return () => clearInterval(interval);
  }, [loadNearby]);

  const toggleAvailable = async () => {
    const newState = !available;
    setAvailable(newState);
    try {
      await api.setAvailability(newState);
      if (newState) loadNearby();
    } catch {
      setAvailable(!newState); // revert
    }
  };

  const requestUndate = (user: NearbyUser) => {
    showAlert(
      'request undate?',
      `send an undate request to ${user.display_name}?`,
      [
        { text: 'cancel', style: 'cancel' },
        {
          text: 'request',
          onPress: async () => {
            try {
              await api.createUndate(user.id);
              showAlert('sent!', 'we will notify you when they respond.');
            } catch (e: any) {
              showAlert('failed', e.message || 'could not send request');
            }
          },
        },
      ]
    );
  };

  const renderUser = ({ item }: { item: NearbyUser }) => (
    <TouchableOpacity style={styles.card} onPress={() => requestUndate(item)}>
      <View style={styles.avatarWrap}>
        {item.avatar_url ? (
          <Text style={styles.avatarPlaceholder}>{item.display_name[0]?.toUpperCase()}</Text>
        ) : (
          <Text style={styles.avatarPlaceholder}>{item.display_name[0]?.toUpperCase()}</Text>
        )}
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.display_name}</Text>
        {item.bio ? <Text style={styles.userBio} numberOfLines={2}>{item.bio}</Text> : null}
        <Text style={styles.distance}>
          {item.distance_meters < 1000
            ? `${item.distance_meters}m away`
            : `${(item.distance_meters / 1000).toFixed(1)}km away`}
        </Text>
      </View>
      <View style={styles.undateBtn}>
        <Text style={styles.undateBtnText}>undate</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>nearby</Text>
        <TouchableOpacity
          style={[styles.availabilityToggle, available ? styles.availableOn : styles.availableOff]}
          onPress={toggleAvailable}
        >
          <Text style={[styles.availabilityText, available ? { color: colors.available } : { color: colors.textMuted }]}>
            {available ? 'available' : 'hidden'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={users}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderUser}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadNearby} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              {available
                ? 'no one nearby right now.\nhead to a bar or event and check back.'
                : 'you are hidden.\ntoggle available to be seen.'}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: { ...typography.title, color: colors.textPrimary },
  availabilityToggle: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  availableOn: { borderColor: colors.available },
  availableOff: { borderColor: colors.border },
  availabilityText: { ...typography.label },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  avatarPlaceholder: { color: '#fff', fontSize: 22, fontWeight: '700' },
  userInfo: { flex: 1 },
  userName: { ...typography.heading, color: colors.textPrimary },
  userBio: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  distance: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  undateBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  undateBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  empty: { paddingVertical: spacing.xl, alignItems: 'center' },
  emptyText: { color: colors.textSecondary, textAlign: 'center', ...typography.body, lineHeight: 24 },
});
