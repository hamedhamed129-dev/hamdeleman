import { fetchProfilesByIds } from './profiles';
import { supabase } from './supabase';
import type { Profile } from './types';

interface LikeRow {
  from_user: string;
  to_user: string;
}

export interface LikeLists {
  sent: Profile[];
  received: Profile[];
}

export async function getLikeStatus(me: string, other: string): Promise<{ sent: boolean; received: boolean }> {
  const [sent, received] = await Promise.all([
    supabase.from('likes').select('id').eq('from_user', me).eq('to_user', other).maybeSingle(),
    supabase.from('likes').select('id').eq('from_user', other).eq('to_user', me).maybeSingle(),
  ]);
  if (sent.error) throw sent.error;
  if (received.error) throw received.error;
  return { sent: sent.data !== null, received: received.data !== null };
}

export async function addLike(toUser: string): Promise<void> {
  const { error } = await supabase.from('likes').insert({ to_user: toUser });
  if (error) throw error;
}

export async function removeLike(me: string, toUser: string): Promise<void> {
  const { error } = await supabase.from('likes').delete().eq('from_user', me).eq('to_user', toUser);
  if (error) throw error;
}

export async function fetchLikeLists(me: string): Promise<LikeLists> {
  const { data, error } = await supabase
    .from('likes')
    .select('from_user, to_user')
    .or(`from_user.eq.${me},to_user.eq.${me}`)
    .order('created_at', { ascending: false });
  if (error) throw error;

  const rows = (data ?? []) as LikeRow[];
  const otherIds = [...new Set(rows.map((row) => (row.from_user === me ? row.to_user : row.from_user)))];
  const profiles = await fetchProfilesByIds(otherIds);
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));

  const sent: Profile[] = [];
  const received: Profile[] = [];
  for (const row of rows) {
    if (row.from_user === me) {
      const profile = profileById.get(row.to_user);
      if (profile) sent.push(profile);
    } else {
      const profile = profileById.get(row.from_user);
      if (profile) received.push(profile);
    }
  }
  return { sent, received };
}
