import { supabase } from './supabase';
import type { Message, Profile } from './types';

export interface Conversation {
  profile: Profile;
  lastMessage: Message;
}

export async function fetchThread(me: string, otherId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(`and(sender_id.eq.${me},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${me})`)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function sendMessage(senderId: string, recipientId: string, body: string): Promise<void> {
  const { error } = await supabase.from('messages').insert({
    sender_id: senderId,
    recipient_id: recipientId,
    body,
  });
  if (error) throw error;
}

export async function fetchConversations(me: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles!messages_sender_id_fkey(id, display_name, photo_path),
      recipient:profiles!messages_recipient_id_fkey(id, display_name, photo_path)
    `)
    .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const map = new Map<string, Conversation>();

  for (const row of data || []) {
    const other = row.sender_id === me ? row.recipient : row.sender;
    if (!other) continue;

    if (!map.has(other.id)) {
      map.set(other.id, {
        profile: other as Profile,
        lastMessage: row as Message,
      });
    }
  }

  return Array.from(map.values());
}

// توابع جدید برای مسدود کردن، گزارش و فایل

export async function blockUser(blockerId: string, blockedId: string) {
  const { error } = await supabase.from('blocks').insert({
    blocker_id: blockerId,
    blocked_id: blockedId,
  });
  if (error) throw error;
}

export async function reportUser(reporterId: string, reportedId: string, reason: string) {
  const { error } = await supabase.from('reports').insert({
    reporter_id: reporterId,
    reported_id: reportedId,
    reason,
  });
  if (error) throw error;
}

export async function isBlocked(me: string, other: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('blocks')
    .select('id')
    .or(`and(blocker_id.eq.${me},blocked_id.eq.${other}),and(blocker_id.eq.${other},blocked_id.eq.${me})`)
    .limit(1);

  if (error) return false;
  return (data?.length ?? 0) > 0;
}

export async function uploadChatFile(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'bin';
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('chat-media').upload(path, file, {
    contentType: file.type,
  });
  if (error) throw error;
  return path;
}

export async function getChatFileUrl(path: string): Promise<string> {
  const { data } = await supabase.storage.from('chat-media').createSignedUrl(path, 3600);
  return data?.signedUrl || '';
}