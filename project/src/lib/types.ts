export type Gender = 'male' | 'female';

export interface Profile {
  id: string;
  display_name: string;
  gender: Gender;
  birth_year: number;
  country: string;
  city: string;
  bio: string;
  photo_path: string | null;
  photo_paths: string[];
  education: string | null;
  occupation: string | null;
  looking_for: string | null;
  interests: string[];
  voice_path: string | null;
}

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
}
