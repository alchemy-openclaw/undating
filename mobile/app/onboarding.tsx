import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { colors, typography, spacing, radius } from '../src/theme';
import { api } from '../src/api';

export default function Onboarding() {
  const [step, setStep] = useState<'phone' | 'code' | 'profile'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    if (!phone || phone.length < 10) {
      setError('Enter a valid phone number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.sendCode(phone);
      setStep('code');
    } catch (e: any) {
      setError(e.message || 'Failed to send code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!code || code.length < 6) {
      setError('Enter the 6-digit code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.verifyPhone(phone, code);
      setStep('profile');
    } catch (e: any) {
      setError(e.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleProfile = async () => {
    if (!name.trim()) {
      setError('Enter your display name');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.updateProfile({ display_name: name.trim(), bio: bio.trim() || undefined });
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.inner}>
        <Text style={styles.logo}>undating</Text>
        <Text style={styles.tagline}>speed dating, anywhere</Text>

        {step === 'phone' && (
          <>
            <Text style={styles.label}>your phone number</Text>
            <TextInput
              style={styles.input}
              placeholder="+1 (555) 555-5555"
              placeholderTextColor={colors.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoCapitalize="none"
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity style={styles.button} onPress={handleSendCode} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>send code</Text>}
            </TouchableOpacity>
          </>
        )}

        {step === 'code' && (
          <>
            <Text style={styles.label}>enter the code we sent</Text>
            <TextInput
              style={styles.input}
              placeholder="000000"
              placeholderTextColor={colors.textMuted}
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity style={styles.button} onPress={handleVerify} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>verify</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setStep('phone')}>
              <Text style={styles.link}>change number</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 'profile' && (
          <>
            <Text style={styles.label}>your name</Text>
            <TextInput
              style={styles.input}
              placeholder="what should people call you?"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />
            <Text style={styles.label}>bio (optional)</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="say something about yourself"
              placeholderTextColor={colors.textMuted}
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={3}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity style={styles.button} onPress={handleProfile} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>start undating</Text>}
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity onPress={() => router.push('/safety')}>
          <Text style={styles.safetyLink}>how undating works</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.lg },
  logo: { ...typography.title, color: colors.primary, textAlign: 'center', marginBottom: spacing.xs },
  tagline: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm, marginTop: spacing.md },
  input: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: 18,
    marginBottom: spacing.sm,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  error: { color: colors.danger, ...typography.caption, marginBottom: spacing.sm },
  link: { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.md, ...typography.caption },
  safetyLink: { color: colors.primary, textAlign: 'center', marginTop: spacing.xl, ...typography.caption },
});
