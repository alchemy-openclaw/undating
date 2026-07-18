import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { colors, typography, spacing, radius } from '../../src/theme';
import { api, undateWsUrl } from '../../src/api';
import { showAlert } from '../../src/alert';
import type { Message, Undate, User } from '../../src/types';

export default function UndateChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const undateId = parseInt(id, 10);
  const [messages, setMessages] = useState<Message[]>([]);
  const [undate, setUndate] = useState<Undate | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  const loadMessages = useCallback(async () => {
    try {
      const [msgRes, undateRes, profile] = await Promise.all([
        api.getMessages(undateId),
        api.listUndates(),
        api.getProfile(),
      ]);
      setMessages(msgRes.messages);
      setCurrentUser(profile);
      const found = undateRes.undates.find((u) => u.id === undateId);
      if (found) setUndate(found);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [undateId]);

  useEffect(() => {
    loadMessages();

    // WebSocket for real-time messages
    const ws = new WebSocket(undateWsUrl(undateId));
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'message') {
        setMessages((prev) => [...prev, data]);
      }
    };

    const interval = setInterval(loadMessages, 15000);
    return () => {
      ws.close();
      clearInterval(interval);
    };
  }, [undateId, loadMessages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const body = input.trim();
    setInput('');
    try {
      const msg = await api.sendMessage(undateId, body);
      setMessages((prev) => [...prev, msg]);
    } catch (e: any) {
      showAlert('failed to send', e.message);
      setInput(body); // restore on failure
    }
  };

  const handleEndUndate = () => {
    showAlert('end undate?', 'this will end the undate. you can still chat afterwards.', [
      { text: 'cancel', style: 'cancel' },
      {
        text: 'end',
        onPress: async () => {
          try {
            await api.undateAction(undateId, 'end');
            loadMessages();
          } catch (e: any) {
            showAlert('failed', e.message);
          }
        },
      },
    ]);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    // Simplified: we don't know current user id here without fetching profile
    // In production, compare item.sender_id to current user id
    const isMe = currentUser ? item.sender_id === currentUser.id : false;
    return (
      <View style={[styles.message, isMe ? styles.messageRight : styles.messageLeft]}>
        <Text style={[styles.messageText, isMe ? styles.messageTextRight : styles.messageTextLeft]}>
          {item.body}
        </Text>
        <Text style={[styles.messageTime, isMe ? styles.messageTimeRight : styles.messageTimeLeft]}>
          {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {undate?.requester_name || 'undate'}
        </Text>
        {undate?.status === 'active' && (
          <TouchableOpacity onPress={handleEndUndate} style={styles.endBtn}>
            <Text style={styles.endBtnText}>end</Text>
          </TouchableOpacity>
        )}
        <View style={{ width: 50 }} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          loading ? null : (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                {undate?.status === 'pending'
                  ? 'undate is pending.\nyou can chat once it is accepted.'
                  : 'say hello!'}
              </Text>
            </View>
          )
        }
      />

      {undate?.status === 'active' || undate?.status === 'completed' ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.inputBar}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="type a message..."
              placeholderTextColor={colors.textMuted}
              multiline
            />
            <TouchableOpacity style={styles.sendBtn} onPress={handleSend} disabled={!input.trim()}>
              <Text style={styles.sendBtnText}>send</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      ) : null}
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
  headerTitle: { ...typography.heading, color: colors.textPrimary, flex: 1, textAlign: 'center' },
  endBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  endBtnText: { color: colors.danger, ...typography.label },
  messageList: { padding: spacing.md, paddingBottom: spacing.lg },
  message: { maxWidth: '75%', marginBottom: spacing.sm },
  messageLeft: { alignSelf: 'flex-start' },
  messageRight: { alignSelf: 'flex-end' },
  messageText: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    fontSize: 16,
  },
  messageTextLeft: { backgroundColor: colors.bgCard, color: colors.textPrimary, borderBottomLeftRadius: 4 },
  messageTextRight: { backgroundColor: colors.primary, color: '#fff', borderBottomRightRadius: 4 },
  messageTime: { fontSize: 11, color: colors.textMuted, marginTop: 2, marginHorizontal: spacing.sm },
  messageTimeLeft: { textAlign: 'left' },
  messageTimeRight: { textAlign: 'right' },
  empty: { paddingVertical: spacing.xl, alignItems: 'center' },
  emptyText: { color: colors.textSecondary, textAlign: 'center', ...typography.body, lineHeight: 24 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
    fontSize: 16,
    maxHeight: 100,
    marginRight: spacing.sm,
  },
  sendBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
  },
  sendBtnText: { color: '#fff', fontWeight: '600' },
});
