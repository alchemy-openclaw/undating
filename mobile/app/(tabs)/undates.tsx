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
import { router } from 'expo-router';
import { colors, typography, spacing, radius } from '../../src/theme';
import { api } from '../../src/api';
import { showAlert } from '../../src/alert';
import type { Undate, User } from '../../src/types';

function timeRemaining(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'ended';
  const mins = Math.floor(ms / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function UndatesScreen() {
  const [undates, setUndates] = useState<Undate[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const loadUndates = useCallback(async () => {
    setLoading(true);
    try {
      const [undateRes, profile] = await Promise.all([api.listUndates(), api.getProfile()]);
      setUndates(undateRes.undates);
      setCurrentUser(profile);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUndates();
    const interval = setInterval(loadUndates, 10000);
    return () => clearInterval(interval);
  }, [loadUndates]);

  const handleAction = (undate: Undate, action: 'accept' | 'decline' | 'end') => {
    const label = action === 'accept' ? 'accept' : action === 'decline' ? 'decline' : 'end';
    showAlert(
      `${label} undate?`,
      action === 'end' ? 'this will end the undate. you can still chat afterwards.' : undefined,
      [
        { text: 'cancel', style: 'cancel' },
        {
          text: label,
          onPress: async () => {
            try {
              await api.undateAction(undate.id, action);
              loadUndates();
            } catch (e: any) {
              showAlert('failed', e.message);
            }
          },
        },
      ]
    );
  };

  const renderUndate = ({ item }: { item: Undate }) => {
    const isRequester = currentUser ? item.requester_id === currentUser.id : false;
    const otherName = isRequester ? item.target_name : item.requester_name;
    const otherAvatar = isRequester ? item.target_avatar : item.requester_avatar;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarText}>{otherName[0]?.toUpperCase()}</Text>
          </View>
          <View style={styles.undateInfo}>
            <Text style={styles.undateName}>{otherName}</Text>
            {item.venue_label ? <Text style={styles.venue}>{item.venue_label}</Text> : null}
            <Text style={styles.status(item.status)}>{item.status}</Text>
          </View>
          {item.status === 'active' && (
            <View style={styles.timerWrap}>
              <Text style={styles.timer}>{timeRemaining(item.expires_at)}</Text>
            </View>
          )}
        </View>

        <View style={styles.actions}>
          {item.status === 'pending' && !isRequester && (
            <>
              <TouchableOpacity style={[styles.btn, styles.btnAccept]} onPress={() => handleAction(item, 'accept')}>
                <Text style={styles.btnText}>accept</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnDecline]} onPress={() => handleAction(item, 'decline')}>
                <Text style={styles.btnText}>decline</Text>
              </TouchableOpacity>
            </>
          )}
          {item.status === 'pending' && isRequester && (
            <Text style={styles.pendingText}>waiting for response...</Text>
          )}
          {item.status === 'active' && (
            <>
              <TouchableOpacity style={[styles.btn, styles.btnChat]} onPress={() => router.push(`/undate/${item.id}`)}>
                <Text style={styles.btnText}>chat</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnEnd]} onPress={() => handleAction(item, 'end')}>
                <Text style={styles.btnText}>end</Text>
              </TouchableOpacity>
            </>
          )}
          {item.status === 'completed' && (
            <>
              <TouchableOpacity style={[styles.btn, styles.btnChat]} onPress={() => router.push(`/undate/${item.id}`)}>
                <Text style={styles.btnText}>continue chat</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnFeedback]} onPress={() => router.push(`/feedback/${item.id}`)}>
                <Text style={styles.btnText}>feedback</Text>
              </TouchableOpacity>
            </>
          )}
          {item.status === 'declined' && (
            <Text style={styles.pendingText}>declined</Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>undates</Text>
      </View>
      <FlatList
        data={undates}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderUndate}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadUndates} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>no undates yet.\nfind someone nearby to get started.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { ...typography.title, color: colors.textPrimary },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  undateInfo: { flex: 1 },
  undateName: { ...typography.heading, color: colors.textPrimary },
  venue: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  status: (status: string) => ({
    ...typography.caption,
    marginTop: 4,
    color: status === 'active' ? colors.available : status === 'pending' ? colors.warning : colors.textMuted,
    textTransform: 'capitalize' as const,
  }),
  timerWrap: {
    backgroundColor: colors.bgSurface,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  timer: { color: colors.warning, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] as const },
  actions: { flexDirection: 'row', gap: spacing.sm },
  btn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  btnAccept: { backgroundColor: colors.available },
  btnDecline: { backgroundColor: colors.danger },
  btnChat: { backgroundColor: colors.primary },
  btnEnd: { backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.danger },
  btnFeedback: { backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.border },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  pendingText: { ...typography.caption, color: colors.textSecondary, flex: 1, textAlign: 'center', paddingVertical: spacing.sm },
  empty: { paddingVertical: spacing.xl, alignItems: 'center' },
  emptyText: { color: colors.textSecondary, textAlign: 'center', ...typography.body, lineHeight: 24 },
});
