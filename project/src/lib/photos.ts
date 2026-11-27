import { supabase } from './supabase';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PROFILE_PHOTOS = 5;

export async function getSignedPhotoUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths || paths.length === 0) return {};

  const urls: Record<string, string> = {};
  const storagePaths: string[] = [];

  for (const path of paths) {
    if (path.startsWith('http')) {
      urls[path] = path; // لینک خارجی مستقیم
    } else {
      storagePaths.push(path);
    }
  }

  if (storagePaths.length > 0) {
    const { data, error } = await supabase.storage.from('avatars').createSignedUrls(storagePaths, 3600);
    if (error) throw error;
    (data || []).forEach((item: any) => {
      if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
    });
  }

  return urls;
}

export async function uploadPhoto(userId: string, file: File): Promise<string> {
  const path = `${userId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from('avatars').upload(path, file, {
    contentType: 'image/jpeg',
    upsert: true,
  });
  if (error) throw error;
  return path;
}

export async function removePhotos(paths: string[]) {
  if (!paths.length) return;
  await supabase.storage.from('avatars').remove(paths);
}

export async function getProfilePhotoUrls(profiles: any[]) {
  const paths = profiles
    .map((p) => p.photo_path)
    .filter((p): p is string => !!p);
  return getSignedPhotoUrls(paths);
}