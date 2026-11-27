import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { VoiceRecorder } from '../components/VoiceRecorder';
import { COUNTRIES, LOCATIONS } from '../data/locations';
import {
  EDUCATION_OPTIONS,
  INTEREST_OPTIONS,
  LOOKING_FOR_OPTIONS,
  MAX_INTERESTS,
} from '../data/profileOptions';
import { calcAge, MIN_AGE } from '../lib/format';
import { useAuth } from '../lib/auth';
import {
  ALLOWED_PHOTO_TYPES,
  getSignedPhotoUrls,
  MAX_PHOTO_BYTES,
  MAX_PROFILE_PHOTOS,
  removePhotos,
  uploadPhoto,
} from '../lib/photos';
import { ProfilePhotoPicker } from '../components/ProfilePhotoPicker';
import { DeleteProfileSection } from '../components/DeleteProfileSection';
import { supabase } from '../lib/supabase';
import { getVoiceUrl, removeVoice, uploadVoice } from '../lib/voice';
import type { Gender, Profile } from '../lib/types';

interface FormValues {
  display_name: string;
  gender: Gender | '';
  birth_year: string;
  country: string;
  city: string;
  bio: string;
  education: string;
  occupation: string;
  looking_for: string;
  interests: string[];
}

type TextField = Exclude<keyof FormValues, 'interests'>;

interface PhotoItem {
  key: string;
  url: string;
  path?: string;
  file?: File;
}

const MAX_BIO_LENGTH = 500;
const MAX_OCCUPATION_LENGTH = 60;

function generateId() {
  return Date.now() + '-' + Math.random().toString(36).slice(2);
}

function toFormValues(profile: Profile | null): FormValues {
  return {
    display_name: profile?.display_name ?? '',
    gender: profile?.gender ?? '',
    birth_year: profile ? String(profile.birth_year) : '',
    country: profile?.country ?? '',
    city: profile?.city ?? '',
    bio: profile?.bio ?? '',
    education: profile?.education ?? '',
    occupation: profile?.occupation ?? '',
    looking_for: profile?.looking_for ?? '',
    interests: profile?.interests ?? [],
  };
}

function validate(values: FormValues): string | null {
  const name = values.display_name.trim();
  if (name.length < 2 || name.length > 40) return 'نام نمایشی باید بین ۲ تا ۴۰ حرف باشد.';
  if (!values.gender) return 'جنسیت خود را انتخاب کنید.';
  const year = Number(values.birth_year);
  const latestAllowedYear = new Date().getFullYear() - MIN_AGE;
  if (!Number.isInteger(year) || year < 1940 || year > latestAllowedYear) {
    return `سال تولد معتبر نیست. باید حداقل ${MIN_AGE} سال داشته باشید.`;
  }
  if (!values.country || !values.city) return 'کشور و شهر خود را انتخاب کنید.';
  if (values.bio.trim().length > MAX_BIO_LENGTH) return `معرفی شما نباید بیشتر از ${MAX_BIO_LENGTH} حرف باشد.`;
  if (values.occupation.trim().length > MAX_OCCUPATION_LENGTH) return `شغل نباید بیشتر از ${MAX_OCCUPATION_LENGTH} حرف باشد.`;
  if (!values.looking_for) return 'بگویید به دنبال چه نوع رابطه‌ای هستید.';
  if (values.interests.length === 0) return 'حداقل یک علاقه‌مندی انتخاب کنید.';
  return null;
}

function FieldLabel({ htmlFor, icon, children }: { htmlFor: string; icon: IconName; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="label-with-icon">
      <Icon name={icon} size={16} />
      {children}
    </label>
  );
}

export function EditProfilePage() {
  const { session, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const userId = session?.user.id ?? '';

  const [values, setValues] = useState<FormValues>(() => toFormValues(profile));
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voiceRemoved, setVoiceRemoved] = useState(false);
  const [savedVoiceUrl, setSavedVoiceUrl] = useState<string | undefined>();
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);

  const isNewProfile = profile === null;
  const cities = values.country ? LOCATIONS[values.country] ?? [] : [];
  const shownVoiceUrl = voicePreviewUrl ?? (voiceRemoved ? null : savedVoiceUrl ?? null);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    getSignedPhotoUrls(profile.photo_paths || [])
      .then((urls) => {
        if (!active) return;
        setPhotos(
          (profile.photo_paths || [])
            .filter((path) => urls[path])
            .map((path) => ({ key: path, url: urls[path], path })),
        );
      })
      .catch(console.error);
    return () => { active = false; };
  }, [profile]);

  useEffect(() => {
    if (!profile?.voice_path) {
      setSavedVoiceUrl(undefined);
      return;
    }
    let active = true;
    getVoiceUrl(profile.voice_path)
      .then((url) => { if (active) setSavedVoiceUrl(url); })
      .catch(console.error);
    return () => { active = false; };
  }, [profile]);

  useEffect(() => {
    if (!voiceBlob) {
      setVoicePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(voiceBlob);
    setVoicePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [voiceBlob]);

  function updateValue(field: TextField, value: string) {
    setValues((c) => ({ ...c, [field]: value }));
    setSaved(false);
  }

  function handleCountryChange(e: ChangeEvent<HTMLSelectElement>) {
    setValues((c) => ({ ...c, country: e.target.value, city: '' }));
    setSaved(false);
  }

  function toggleInterest(interest: string) {
    setValues((c) => {
      const selected = c.interests.includes(interest);
      if (!selected && c.interests.length >= MAX_INTERESTS) return c;
      const interests = selected
        ? c.interests.filter((i) => i !== interest)
        : [...c.interests, interest];
      return { ...c, interests };
    });
    setSaved(false);
  }

  function handlePhotosSelected(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    try {
      const added = files.map((file) => ({
        key: generateId(),
        url: URL.createObjectURL(file),
        file,
      }));
      setPhotos((prev) => [...prev, ...added]);
      setSaved(false);
    } catch (err) {
      alert('خطا در پردازش عکس: ' + (err as Error).message);
    }
  }

  function handlePhotoRemove(key: string) {
    setPhotos((prev) => prev.filter((p) => p.key !== key));
    setSaved(false);
  }

  function handleVoiceRecorded(blob: Blob) {
    setVoiceBlob(blob);
    setVoiceRemoved(false);
    setSaved(false);
  }

  function handleVoiceRemove() {
    setVoiceBlob(null);
    setVoiceRemoved(true);
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validate(values);
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const photoPaths: string[] = [];
      for (const item of photos) {
        if (item.path) photoPaths.push(item.path);
        else if (item.file) {
          try {
            photoPaths.push(await uploadPhoto(userId, item.file));
          } catch (err: any) {
            alert('خطای آپلود: ' + err.message);
            throw err;
          }
        }
      }

      const voicePath = voiceBlob
        ? await uploadVoice(userId, voiceBlob)
        : voiceRemoved ? null : (profile?.voice_path ?? null);

      const fields = {
        display_name: values.display_name.trim(),
        gender: values.gender,
        birth_year: Number(values.birth_year),
        country: values.country,
        city: values.city,
        bio: values.bio.trim(),
        photo_path: photoPaths[0] ?? null,
        photo_paths: photoPaths,
        education: values.education || null,
        occupation: values.occupation.trim() || null,
        looking_for: values.looking_for,
        interests: values.interests,
        voice_path: voicePath,
      };

      const { error: saveError } = isNewProfile
        ? await supabase.from('profiles').insert(fields)
        : await supabase.from('profiles').update(fields).eq('id', userId);

      if (saveError) throw saveError;

      await refreshProfile();
      setSaved(true);
      if (isNewProfile) navigate('/', { replace: true });
    } catch (cause: any) {
      setError(cause?.message || 'ذخیره پروفایل انجام نشد.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>{isNewProfile ? 'تکمیل پروفایل' : 'پروفایل من'}</h1>
        <p>
          {isNewProfile
            ? 'این اطلاعات به دیگران نشان داده می‌شود. پس از ذخیره، به جستجو هدایت می‌شوید.'
            : 'اطلاعات پروفایل خود را به‌روز کنید.'}
        </p>
      </div>

      <form className="card stack" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {saved && <div className="alert alert-success" role="status">پروفایل شما ذخیره شد.</div>}

        <ProfilePhotoPicker photos={photos} onSelect={handlePhotosSelected} onRemove={handlePhotoRemove} />

        <h2 className="form-section-title">اطلاعات پایه</h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="profile-name">نام نمایشی</label>
            <input
              id="profile-name"
              className="input"
              value={values.display_name}
              maxLength={40}
              onChange={(e) => updateValue('display_name', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="profile-gender">جنسیت</label>
            <select
              id="profile-gender"
              className="input"
              value={values.gender}
              onChange={(e) => updateValue('gender', e.target.value)}
            >
              <option value="">انتخاب کنید</option>
              <option value="male">مرد</option>
              <option value="female">زن</option>
            </select>
          </div>
          <div className="field">
            <FieldLabel htmlFor="profile-birth-year" icon="calendar">سال تولد</FieldLabel>
            <input
              id="profile-birth-year"
              className="input"
              type="number"
              inputMode="numeric"
              min={1940}
              max={new Date().getFullYear() - MIN_AGE}
              dir="ltr"
              value={values.birth_year}
              onChange={(e) => updateValue('birth_year', e.target.value)}
            />
            {values.birth_year && Number.isInteger(Number(values.birth_year)) && (
              <span className="meta">سن: {calcAge(Number(values.birth_year))} سال</span>
            )}
          </div>
          <div className="field">
            <FieldLabel htmlFor="profile-country" icon="location">کشور</FieldLabel>
            <select id="profile-country" className="input" value={values.country} onChange={handleCountryChange}>
              <option value="">انتخاب کنید</option>
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>{country}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <FieldLabel htmlFor="profile-city" icon="location">شهر</FieldLabel>
            <select
              id="profile-city"
              className="input"
              value={values.city}
              disabled={!values.country}
              onChange={(e) => updateValue('city', e.target.value)}
            >
              <option value="">{values.country ? 'انتخاب کنید' : 'ابتدا کشور را انتخاب کنید'}</option>
              {cities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        </div>

        <h2 className="form-section-title">ویژگی‌های شخصی</h2>
        <div className="grid-2">
          <div className="field">
            <FieldLabel htmlFor="profile-education" icon="graduation">تحصیلات (اختیاری)</FieldLabel>
            <select
              id="profile-education"
              className="input"
              value={values.education}
              onChange={(e) => updateValue('education', e.target.value)}
            >
              <option value="">انتخاب کنید</option>
              {EDUCATION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <FieldLabel htmlFor="profile-occupation" icon="briefcase">شغل (اختیاری)</FieldLabel>
            <input
              id="profile-occupation"
              className="input"
              value={values.occupation}
              maxLength={MAX_OCCUPATION_LENGTH}
              onChange={(e) => updateValue('occupation', e.target.value)}
            />
          </div>
          <div className="field wide">
            <FieldLabel htmlFor="profile-looking-for" icon="target">به دنبال چه نوع رابطه‌ای هستید؟</FieldLabel>
            <select
              id="profile-looking-for"
              className="input"
              value={values.looking_for}
              onChange={(e) => updateValue('looking_for', e.target.value)}
            >
              <option value="">انتخاب کنید</option>
              {LOOKING_FOR_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <FieldLabel htmlFor="profile-interests" icon="sparkles">
            علاقه‌مندی‌ها (حداکثر {MAX_INTERESTS} مورد)
          </FieldLabel>
          <div id="profile-interests" className="chip-list">
            {INTEREST_OPTIONS.map((option) => {
              const selected = values.interests.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  className={selected ? 'chip chip-selected' : 'chip'}
                  aria-pressed={selected}
                  onClick={() => toggleInterest(option.value)}
                >
                  <Icon name="heart" size={12} />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label htmlFor="profile-bio">معرفی کوتاه (اختیاری)</label>
          <textarea
            id="profile-bio"
            className="input"
            maxLength={MAX_BIO_LENGTH}
            value={values.bio}
            onChange={(e) => updateValue('bio', e.target.value)}
          />
          <span className="meta">{values.bio.length} / {MAX_BIO_LENGTH}</span>
        </div>

        <div className="field">
          <span className="field-label label-with-icon">
            <Icon name="mic" size={16} />
            معرفی صوتی (اختیاری)
          </span>
          <VoiceRecorder
            previewUrl={shownVoiceUrl}
            onRecorded={handleVoiceRecorded}
            onRemove={handleVoiceRemove}
          />
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'در حال ذخیره...' : isNewProfile ? 'ذخیره و ورود به جستجو' : 'ذخیره تغییرات'}
          </button>
        </div>
      </form>

      {profile && !isNewProfile && <DeleteProfileSection profile={profile} />}
    </div>
  );
}