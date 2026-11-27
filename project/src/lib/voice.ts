import { supabase } from './supabase';

const VOICE_BUCKET = 'voice-intros';
const SIGNED_URL_SECONDS = 3600;

export const MAX_VOICE_BYTES = 3 * 1024 * 1024;
export const MAX_VOICE_SECONDS = 60;

const EXTENSION_BY_TYPE: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
};

export function pickRecordingMimeType(): string | null {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

export function baseMimeType(type: string): string {
  return type.split(';')[0].trim();
}

export async function uploadVoice(userId: string, blob: Blob): Promise<string> {
  const type = baseMimeType(blob.type);
  const extension = EXTENSION_BY_TYPE[type];
  if (!extension) throw new Error(`unsupported voice type: ${type}`);
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(VOICE_BUCKET)
    .upload(path, blob, { contentType: type, upsert: false });
  if (error) throw error;
  return path;
}

export async function getVoiceUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(VOICE_BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

export async function removeVoice(path: string): Promise<void> {
  const { error } = await supabase.storage.from(VOICE_BUCKET).remove([path]);
  if (error) console.error('old voice removal failed', error);
}
