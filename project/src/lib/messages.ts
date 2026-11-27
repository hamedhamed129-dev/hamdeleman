import { fetchProfilesByIds } from './profiles';
import { supabase } from './supabase';
import type { Message, Profile } from './types';

const MESSAGE_COLUMNS = 'id, sender_id, recipient_id, body, created_at';
const HISTORY_LIMIT = 500;

export interface Conversation {
  profile: Profile;
  lastMessage: Message;
}

export async function fetchConversations(me: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('messages')
    .select(MESSAGE_COLUMNS)
    .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
    .order('created_at', { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) throw error;

  const latestByOther = new Map<string, Message>();
  for (const message of (data ?? []) as Message[]) {
    const otherId = message.sender_id === me ? message.recipient_id : message.sender_id;
    if (!latestByOther.has(otherId)) latestByOther.set(otherId, message);
  }

  const profiles = await fetchProfilesByIds([...latestByOther.keys()]);
  const conversations: Conversation[] = [];
  for (const profile of profiles) {
    const lastMessage = latestByOther.get(profile.id);
    if (lastMessage) conversations.push({ profile, lastMessage });
  }
  conversations.sort((a, b) => b.lastMessage.created_at.localeCompare(a.lastMessage.created_at));
  return conversations;
}

export async function fetchThread(me: string, other: string): Promise<Message[]> {
  const [sent, received] = await Promise.all([
    supabase
      .from('messages')
      .select(MESSAGE_COLUMNS)
      .eq('sender_id', me)
      .eq('recipient_id', other)
      .limit(HISTORY_LIMIT),
    supabase
      .from('messages')
      .select(MESSAGE_COLUMNS)
      .eq('sender_id', other)
      .eq('recipient_id', me)
      .limit(HISTORY_LIMIT),
  ]);
  if (sent.error) throw sent.error;
  if (received.error) throw received.error;

  const merged = [...((sent.data ?? []) as Message[]), ...((received.data ?? []) as Message[])];
  return merged.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function sendMessage(recipientId: string, body: string): Promise<void> {
  const { error } = await supabase.from('messages').insert({ recipient_id: recipientId, body });
  if (error) throw error;
}
