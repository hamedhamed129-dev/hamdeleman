import { removePhotos } from './photos';
import { supabase } from './supabase';
import { removeVoice } from './voice';
import type { Gender, Profile } from './types';

export const PROFILE_COLUMNS =
  'id, display_name, gender, birth_year, country, city, bio, photo_path, photo_paths, education, occupation, looking_for, interests, voice_path';

export interface ProfileFilters {
  gender: '' | Gender;
  country: string;
  city: string;
  name: string;
  ageMin: string;
  ageMax: string;
}

export const EMPTY_FILTERS: ProfileFilters = {
  gender: '',
  country: '',
  city: '',
  name: '',
  ageMin: '',
  ageMax: '',
};

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function fetchProfilesByIds(ids: string[]): Promise<Profile[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).in('id', ids);
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function searchProfiles(userId: string, filters: ProfileFilters): Promise<Profile[]> {
  const currentYear = new Date().getFullYear();
  let query = supabase.from('profiles').select(PROFILE_COLUMNS).neq('id', userId);

  if (filters.gender) query = query.eq('gender', filters.gender);
  if (filters.country) query = query.eq('country', filters.country);
  if (filters.city) query = query.eq('city', filters.city);

  const name = filters.name.trim();
  if (name) query = query.ilike('display_name', `%${name}%`);

  const minAge = Number(filters.ageMin);
  if (filters.ageMin && Number.isFinite(minAge)) query = query.lte('birth_year', currentYear - minAge);

  const maxAge = Number(filters.ageMax);
  if (filters.ageMax && Number.isFinite(maxAge)) query = query.gte('birth_year', currentYear - maxAge);

  const { data, error } = await query.order('created_at', { ascending: false }).limit(60);
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function deleteProfile(profile: Profile): Promise<void> {
  const { data, error } = await supabase.from('profiles').delete().eq('id', profile.id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('profile was not deleted');
  await removePhotos(profile.photo_paths);
  if (profile.voice_path) await removeVoice(profile.voice_path);
}
