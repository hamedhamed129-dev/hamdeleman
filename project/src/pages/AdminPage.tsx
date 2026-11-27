import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { fetchAllProfiles, fetchSiteStats } from '../lib/admin';
import { deleteProfile } from '../lib/profiles';
import { useAuth } from '../lib/auth';
import { calcAge, GENDER_LABELS } from '../lib/format';
import { getProfilePhotoUrls } from '../lib/photos';
import type { Profile } from '../lib/types';

interface SiteStats {
  members: number;
  likes: number;
}

export function AdminPage() {
  const { session } = useAuth();
  const adminId = session?.user.id;
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [nextStats, rows] = await Promise.all([fetchSiteStats(), fetchAllProfiles()]);
        const urls = await getProfilePhotoUrls(rows);
        if (!active) return;
        setStats(nextStats);
        setProfiles(rows);
        setPhotoUrls(urls);
      } catch (cause) {
        console.error('admin load failed', cause);
        if (active) setError('اطلاعات مدیریت بارگذاری نشد. دوباره تلاش کنید.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(profile: Profile) {
    setDeletingId(profile.id);
    setError(null);
    setNotice(null);
    try {
      await deleteProfile(profile);
      setProfiles((current) => current.filter((item) => item.id !== profile.id));
      setStats(await fetchSiteStats());
      setNotice(`پروفایل ${profile.display_name} حذف شد.`);
    } catch (cause) {
      console.error('admin delete failed', cause);
      setError('حذف پروفایل انجام نشد. دوباره تلاش کنید.');
    } finally {
      setDeletingId(null);
      setConfirmingId(null);
    }
  }

  if (loading) return <div className="page-loading">در حال بارگذاری...</div>;

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>پنل مدیریت</h1>
        <p>مدیریت اعضا و علاقه‌های ثبت‌شده در همدل من</p>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      {stats && (
        <div className="stats-grid">
          <div className="card stat-card">
            <span className="detail-icon">
              <Icon name="user" size={18} />
            </span>
            <div>
              <span className="meta">تعداد اعضا</span>
              <p className="stat-value">{stats.members}</p>
            </div>
          </div>
          <div className="card stat-card">
            <span className="detail-icon">
              <Icon name="heart" size={18} />
            </span>
            <div>
              <span className="meta">تعداد علاقه‌ها</span>
              <p className="stat-value">{stats.likes}</p>
            </div>
          </div>
        </div>
      )}

      <h2 className="form-section-title">آخرین اعضا (حداکثر ۲۰۰ نفر)</h2>

      {profiles.length === 0 ? (
        <div className="empty-state">هنوز عضوی ثبت نشده است.</div>
      ) : (
        <div className="admin-list">
          {profiles.map((profile) => {
            const isSelf = profile.id === adminId;
            const confirming = confirmingId === profile.id;
            const deleting = deletingId === profile.id;
            return (
              <div key={profile.id} className="card admin-row">
                <div className="admin-row-photo">
                  {photoUrls[profile.id] ? (
                    <img src={photoUrls[profile.id]} alt="" loading="lazy" />
                  ) : (
                    <span>{profile.display_name.charAt(0)}</span>
                  )}
                </div>
                <div className="admin-row-info">
                  <h3>{profile.display_name}</h3>
                  <p className="meta">
                    {GENDER_LABELS[profile.gender]}، {calcAge(profile.birth_year)} ساله، {profile.city}،{' '}
                    {profile.country}
                  </p>
                </div>
                <div className="admin-row-actions">
                  <Link to={`/people/${profile.id}`} className="btn btn-ghost">مشاهده</Link>
                  {isSelf ? (
                    <span className="meta">حساب شما</span>
                  ) : confirming ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-accent"
                        disabled={deleting}
                        onClick={() => handleDelete(profile)}
                      >
                        {deleting ? 'در حال حذف...' : 'تأیید حذف'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={deleting}
                        onClick={() => setConfirmingId(null)}
                      >
                        انصراف
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-outline" onClick={() => setConfirmingId(profile.id)}>
                      <Icon name="trash" size={16} />
                      حذف
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
