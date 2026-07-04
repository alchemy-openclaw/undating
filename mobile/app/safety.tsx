import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, typography, spacing, radius } from '../src/theme';

export default function SafetyScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>how undating works</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>what is an undate?</Text>
          <Text style={styles.body}>
            an undate is a short, time-boxed micro-date. 30 minutes, maybe less. you spot someone nearby
            who is available, you send a request, and if they accept, you meet up. when the timer runs out,
            the undate is over. simple.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>finding people</Text>
          <Text style={styles.body}>
            the discover tab shows people within 500 meters who have made themselves available.
            you only appear on someone else's discover list when you toggle yourself "available."
            toggle off whenever you want -- you disappear immediately.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>the timer</Text>
          <Text style={styles.body}>
            every undate has a countdown. when time is up, the undate ends automatically.
            either person can also end it early. this is not a suggestion -- the point is to
            keep things light and move on.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>don't overstay</Text>
          <Text style={styles.body}>
            when the undate ends, say your goodbyes and part ways. after each undate, both people
            can leave feedback, including whether the other person left gracefully.
            {"\n\n"}
            if someone doesn't respect the time boundary, report it in feedback.
            repeated reports of overstaying lead to account restrictions and bans.
            this is how we keep undating safe and fun for everyone.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>after the undate</Text>
          <Text style={styles.body}>
            if both people want to keep talking, the chat stays open after the undate ends.
            there's no pressure -- you can also just walk away. the undate is the point;
            everything after is optional.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>bars and events</Text>
          <Text style={styles.body}>
            bars, cafes, and event venues can promote undating nights. when you show up at a
            promoted venue, you will see more people in your discover list. the app is designed
            to work best when people are gathered in the same place.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>be real</Text>
          <Text style={styles.body}>
            use your real first name. be honest in your bio. this is about making genuine
            introductions, not collecting matches. quality over quantity. if someone is making
            you uncomfortable, end the undate, leave feedback, and you can block them from
            contacting you again.
          </Text>
        </View>

        <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()}>
          <Text style={styles.doneBtnText}>got it</Text>
        </TouchableOpacity>
      </ScrollView>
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
  content: { padding: spacing.lg, paddingBottom: spacing.xl },
  section: { marginBottom: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.primary, marginBottom: spacing.sm },
  body: { ...typography.body, color: colors.textSecondary, lineHeight: 24 },
  doneBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  doneBtnText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});
