import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { colors, typography, spacing, radius } from '../../src/theme';
import { api } from '../../src/api';
import { showAlert } from '../../src/alert';

export default function FeedbackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const undateId = parseInt(id, 10);
  const [rating, setRating] = useState(0);
  const [leftGracefully, setLeftGracefully] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      showAlert('select a rating', 'please rate your experience 1-5 stars');
      return;
    }
    setSubmitting(true);
    try {
      await api.submitFeedback(undateId, rating, leftGracefully, comment.trim() || undefined);
      showAlert('thanks!', 'your feedback has been submitted', [
        { text: 'ok', onPress: () => router.replace('/(tabs)') },
      ]);
    } catch (e: any) {
      showAlert('error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>feedback</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.content}>
        <Text style={styles.question}>how was your undate?</Text>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((n) => (
            <TouchableOpacity key={n} onPress={() => setRating(n)}>
              <Text style={[styles.star, n <= rating ? styles.starActive : styles.starInactive]}>
                {'\u2605'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.question}>did they leave when the undate ended?</Text>
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggle, leftGracefully ? styles.toggleActive : null]}
            onPress={() => setLeftGracefully(true)}
          >
            <Text style={[styles.toggleText, leftGracefully ? styles.toggleTextActive : null]}>yes, respectfully</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggle, !leftGracefully ? styles.toggleActiveBad : null]}
            onPress={() => setLeftGracefully(false)}
          >
            <Text style={[styles.toggleText, !leftGracefully ? styles.toggleTextActive : null]}>no, overstayed</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.question}>anything else? (optional)</Text>
        <TextInput
          style={styles.input}
          value={comment}
          onChangeText={setComment}
          placeholder="share your experience..."
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {!leftGracefully && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              reports of overstaying help keep undating safe. repeated reports may result in account restrictions.
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>submit feedback</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: spacing.sm },
  backText: { color: colors.primary, ...typography.label },
  title: { ...typography.heading, color: colors.textPrimary },
  content: { padding: spacing.lg },
  question: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.md, marginTop: spacing.lg },
  stars: { flexDirection: 'row', marginBottom: spacing.md },
  star: { fontSize: 40, marginHorizontal: spacing.xs },
  starActive: { color: colors.warning },
  starInactive: { color: colors.bgSurface },
  toggleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  toggle: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  toggleActive: { backgroundColor: colors.available, borderColor: colors.available },
  toggleActiveBad: { backgroundColor: colors.danger, borderColor: colors.danger },
  toggleText: { color: colors.textSecondary, ...typography.label },
  toggleTextActive: { color: '#fff' },
  input: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: 16,
    minHeight: 80,
    marginBottom: spacing.md,
  },
  notice: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  noticeText: { color: colors.danger, ...typography.caption, lineHeight: 20 },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  submitBtnText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});
