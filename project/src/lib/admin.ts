import { PROFILE_COLUMNS } from './profiles';
import { supabase } from './supabase';
import type { Profile } from './types';

export async function checkIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) {
    console.error('admin check failed', error);
    return false;
  }
  return data === true;
}

export async function fetchSiteStats(): Promise<{ members: number; likes: number }> {
  const [members, likes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('likes').select('from_user', { count: 'exact', head: true }),
  ]);
  if (members.error) throw members.error;
  if (likes.error) throw likes.error;
  return { members: members.count ?? 0, likes: likes.count ?? 0 };
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as Profile[];
}
