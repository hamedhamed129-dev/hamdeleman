import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { EDUCATION_OPTIONS, interestLabel, LOOKING_FOR_OPTIONS, optionLabel } from '../data/profileOptions';
import { calcAge, GENDER_LABELS } from '../lib/format';
import { useAuth } from '../lib/auth';
import { getSignedPhotoUrls } from '../lib/photos';
import { fetchProfile } from '../lib/profiles';
import { getVoiceUrl } from '../lib/voice';
import { getCompatibility } from '../lib/compatibility';
import { addLike, getLikeStatus, removeLike } from '../lib/social';
import type { Profile } from '../lib/types';

type LoadState = 'loading' | 'ready' | 'missing' | 'error';

function DetailRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="detail-row">
      <span className="detail-icon">
        <Icon name={icon} size={18} />
      </span>
      <div>
        <span className="meta">{label}</span>
        <p>{value || 'ثبت نشده'}</p>
      </div>
    </div>
  );
}

export function ProfileViewPage() {
  const { id = '' } = useParams();
  const { session, profile: viewer } = useAuth();
  const me = session?.user.id ?? '';
  const isOwnProfile = me === id;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [activePhoto, setActivePhoto] = useState(0);
  const [voiceUrl, setVoiceUrl] = useState<string | undefined>();
  const [liked, setLiked] = useState(false);
  const [likedMe, setLikedMe] = useState(false);
  const [state, setState] = useState<LoadState>('loading');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    let active = true;
    (async () => {
      setState('loading');
      try {
        const found = await fetchProfile(id);
        if (!active) return;
        if (!found) {
          setState('missing');
          return;
        }
        const voice = found.voice_path
          ? await getVoiceUrl(found.voice_path).catch((cause) => {
              console.error('voice load failed', cause);
              return undefined;
            })
          : undefined;
        const [urls, likes] = await Promise.all([
          getSignedPhotoUrls(found.photo_paths),
          isOwnProfile ? Promise.resolve({ sent: false, received: false }) : getLikeStatus(me, id),
        ]);
        if (!active) return;
        setProfile(found);
        setPhotoUrls(found.photo_paths.map((path) => urls[path]).filter((url): url is string => Boolean(url)));
        setActivePhoto(0);
        setVoiceUrl(voice);
        setLiked(likes.sent);
        setLikedMe(likes.received);
        setState('ready');
      } catch (cause) {
        console.error('profile view failed', cause);
        if (active) setState('error');
      }
    })();
    return () => {
      active = false;
    };
  }, [id, me, isOwnProfile]);

  async function toggleLike() {
    setBusy(true);
    setActionError(null);
    try {
      if (liked) {
        await removeLike(me, id);
      } else {
        await addLike(id);
      }
      setLiked(!liked);
    } catch (cause) {
      console.error('like update failed', cause);
      setActionError('ثبت علاقه انجام نشد. دوباره تلاش کنید.');
    } finally {
      setBusy(false);
    }
  }

  if (state === 'loading') return <div className="page-loading">در حال بارگذاری پروفایل...</div>;
  if (state === 'missing') return <div className="empty-state">این پروفایل پیدا نشد.</div>;
  if (state === 'error' || !profile) {
    return <div className="alert alert-error" role="alert">پروفایل بارگذاری نشد. صفحه را دوباره باز کنید.</div>;
  }

  const isMatch = liked && likedMe;
  const compatibility = viewer && !isOwnProfile ? getCompatibility(viewer, profile) : null;

  return (
    <div className="profile-detail page-enter">
      <div className="stack-tight">
        <div className="profile-detail-photo">
          {photoUrls[activePhoto] ? (
            <img src={photoUrls[activePhoto]} alt={profile.display_name} />
          ) : (
            <span>{profile.display_name.charAt(0)}</span>
          )}
        </div>
        {photoUrls.length > 1 && (
          <div className="profile-thumbs">
            {photoUrls.map((url, index) => (
              <button
                key={url}
                type="button"
                className={index === activePhoto ? 'profile-thumb profile-thumb-active' : 'profile-thumb'}
                aria-label={`عکس ${index + 1}`}
                aria-pressed={index === activePhoto}
                onClick={() => setActivePhoto(index)}
              >
                <img src={url} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="stack">
        <div>
          <h1>{profile.display_name}</h1>
          <div className="meta-row">
            <span className="meta-chip">
              <Icon name="user" size={14} />
              {GENDER_LABELS[profile.gender]}
            </span>
            <span className="meta-chip">
              <Icon name="calendar" size={14} />
              {calcAge(profile.birth_year)} ساله
            </span>
            <span className="meta-chip">
              <Icon name="location" size={14} />
              {profile.city}، {profile.country}
            </span>
          </div>
        </div>

        {isMatch && <span className="badge">هم‌پسند شدید</span>}
        {!isMatch && likedMe && !isOwnProfile && <span className="badge">این کاربر شما را پسندیده است</span>}

        <div className="card">
          <h2 className="field-label">درباره من</h2>
          <p className="bio">{profile.bio || 'معرفی‌ای ثبت نشده است.'}</p>
        </div>

        {compatibility && (
          <div className="card match-card">
            <h2 className="field-label label-with-icon">
              <Icon name="heart" size={16} />
              تطابق با شما
            </h2>
            <div className="match-meter">
              <span className="match-percent">{compatibility.percent}٪</span>
              <div
                className="match-bar"
                role="img"
                aria-label={`${compatibility.percent} درصد تطابق`}
              >
                <div className="match-bar-fill" style={{ width: `${compatibility.percent}%` }} />
              </div>
            </div>
            {compatibility.sharedInterests.length > 0 ? (
              <div className="chip-list">
                {compatibility.sharedInterests.map((interest) => (
                  <span key={interest} className="chip chip-selected">{interestLabel(interest)}</span>
                ))}
              </div>
            ) : (
              <p className="meta">علاقه‌مشترکی ندارید.</p>
            )}
          </div>
        )}

        {voiceUrl && (
          <div className="card">
            <h2 className="field-label label-with-icon">
              <Icon name="mic" size={16} />
              معرفی صوتی
            </h2>
            <audio className="voice-audio" controls src={voiceUrl} />
          </div>
        )}

        <div className="card stack">
          <DetailRow icon="graduation" label="تحصیلات" value={optionLabel(EDUCATION_OPTIONS, profile.education)} />
          <DetailRow icon="briefcase" label="شغل" value={profile.occupation ?? ''} />
          <DetailRow icon="target" label="به دنبال" value={optionLabel(LOOKING_FOR_OPTIONS, profile.looking_for)} />
          <div className="detail-row">
            <span className="detail-icon">
              <Icon name="sparkles" size={18} />
            </span>
            <div className="stack-tight">
              <span className="meta">علاقه‌مندی‌ها</span>
              {profile.interests.length === 0 ? (
                <p>ثبت نشده</p>
              ) : (
                <div className="chip-list">
                  {profile.interests.map((interest) => (
                    <span key={interest} className="chip">
                      <Icon name="heart" size={12} />
                      {interestLabel(interest)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {isOwnProfile ? (
          <div>
            <Link to="/profile/edit" className="btn btn-outline">ویرایش پروفایل من</Link>
          </div>
        ) : (
          <div className="stack">
            {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
            <div className="row">
              <button
                type="button"
                className={liked ? 'btn btn-outline' : 'btn btn-accent'}
                onClick={toggleLike}
                disabled={busy}
              >
                <Icon name="heart" size={18} />
                {liked ? 'لغو پسندیدن' : 'پسندیدن'}
              </button>
              <Link to={`/messages/${profile.id}`} className="btn btn-primary">ارسال پیام</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
