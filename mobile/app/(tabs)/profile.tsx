import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, typography, spacing, radius } from '../../src/theme';
import { api } from '../../src/api';
import { showAlert } from '../../src/alert';
import { stopLocationTracking } from '../../src/location';
import type { User } from '../../src/types';

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const profile = await api.getProfile();
      setUser(profile);
      setName(profile.display_name || '');
      setBio(profile.bio || '');
      setAge(profile.age ? String(profile.age) : '');
      setGender(profile.gender || '');
    } catch {
      // If not authenticated, go to onboarding
      router.replace('/onboarding');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateProfile({
        display_name: name.trim(),
        bio: bio.trim() || undefined,
        age: age ? parseInt(age, 10) : undefined,
        gender: gender.trim() || undefined,
      });
      showAlert('saved', 'your profile has been updated');
    } catch (e: any) {
      showAlert('error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    showAlert('log out?', '', [
      { text: 'cancel', style: 'cancel' },
      {
        text: 'log out',
        style: 'destructive',
        onPress: async () => {
          await stopLocationTracking();
          await api.logout();
          router.replace('/onboarding');
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>profile</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarText}>{name[0]?.toUpperCase() || '?'}</Text>
        </View>

        <Text style={styles.label}>display name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="your name" placeholderTextColor={colors.textMuted} />

        <Text style={styles.label}>bio</Text>
        <TextInput
          style={[styles.input, { height: 80 }]}
          value={bio}
          onChangeText={setBio}
          placeholder="say something about yourself"
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>age</Text>
        <TextInput style={styles.input} value={age} onChangeText={setAge} placeholder="optional" placeholderTextColor={colors.textMuted} keyboardType="number-pad" />

        <Text style={styles.label}>gender</Text>
        <TextInput style={styles.input} value={gender} onChangeText={setGender} placeholder="optional" placeholderTextColor={colors.textMuted} />

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>save</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/safety')}>
          <Text style={styles.safetyLink}>how undating works</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>log out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { ...typography.title, color: colors.textPrimary },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: '700' },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm, marginTop: spacing.md },
  input: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  safetyLink: { color: colors.primary, textAlign: 'center', marginTop: spacing.lg, ...typography.caption },
  logoutBtn: { marginTop: spacing.xl, alignSelf: 'center' },
  logoutText: { color: colors.danger, ...typography.label },
});
