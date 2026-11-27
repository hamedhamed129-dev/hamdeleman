import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProfileCard } from '../components/ProfileCard';
import { COUNTRIES, LOCATIONS } from '../data/locations';
import { useAuth } from '../lib/auth';
import { getCompatibility } from '../lib/compatibility';
import { getProfilePhotoUrls } from '../lib/photos';
import { EMPTY_FILTERS, searchProfiles, type ProfileFilters } from '../lib/profiles';
import type { Profile } from '../lib/types';

const BROWSE_HERO_IMAGE = 'https://images.pexels.com/photos/10099212/pexels-photo-10099212.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

export function BrowsePage() {
  const { session, profile: viewer } = useAuth();
  const userId = session?.user.id;
  const [filters, setFilters] = useState<ProfileFilters>(EMPTY_FILTERS);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cities = filters.country ? LOCATIONS[filters.country] ?? [] : [];
  const hasActiveFilters = Object.values(filters).some((value) => value !== '');

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const rows = await searchProfiles(userId, filters);
        const urls = await getProfilePhotoUrls(rows);
        if (!active) return;
        setProfiles(rows);
        setPhotoUrls(urls);
      } catch (cause) {
        console.error('profile search failed', cause);
        if (active) setError('فهرست پروفایل‌ها بارگذاری نشد. دوباره تلاش کنید.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId, filters]);

  function updateFilter(patch: Partial<ProfileFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  return (
    <div className="page-enter">
      <section className="browse-hero">
        <img src={BROWSE_HERO_IMAGE} alt="" aria-hidden="true" />
        <div>
          <h1>جستجوی همراه</h1>
          <p>پروفایل‌های مناسب خود را با فیلترها پیدا کنید و قلب‌ها را به سوی هم بفرستید.</p>
        </div>
      </section>

      <div className="card filter-bar">
        <div className="field wide">
          <label htmlFor="filter-name">جستجوی نام</label>
          <input
            id="filter-name"
            className="input"
            placeholder="نام را وارد کنید"
            value={filters.name}
            onChange={(event) => updateFilter({ name: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="filter-gender">جنسیت</label>
          <select
            id="filter-gender"
            className="input"
            value={filters.gender}
            onChange={(event) => updateFilter({ gender: event.target.value as ProfileFilters['gender'] })}
          >
            <option value="">همه</option>
            <option value="male">مرد</option>
            <option value="female">زن</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-country">کشور</label>
          <select
            id="filter-country"
            className="input"
            value={filters.country}
            onChange={(event) => updateFilter({ country: event.target.value, city: '' })}
          >
            <option value="">همه کشورها</option>
            {COUNTRIES.map((country) => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-city">شهر</label>
          <select
            id="filter-city"
            className="input"
            value={filters.city}
            disabled={!filters.country}
            onChange={(event) => updateFilter({ city: event.target.value })}
          >
            <option value="">همه شهرها</option>
            {cities.map((city) => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-age-min">حداقل سن</label>
          <input
            id="filter-age-min"
            className="input"
            type="number"
            min={18}
            max={99}
            dir="ltr"
            value={filters.ageMin}
            onChange={(event) => updateFilter({ ageMin: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="filter-age-max">حداکثر سن</label>
          <input
            id="filter-age-max"
            className="input"
            type="number"
            min={18}
            max={99}
            dir="ltr"
            value={filters.ageMax}
            onChange={(event) => updateFilter({ ageMax: event.target.value })}
          />
        </div>
        {hasActiveFilters && (
          <div className="row wide">
            <button type="button" className="btn btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
              پاک کردن فیلترها
            </button>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <div className="page-loading">در حال جستجو...</div>}

      {!loading && !error && profiles.length === 0 && (
        <div className="empty-state">
          <p>پروفایلی با این فیلترها پیدا نشد.</p>
          <p>فیلترها را تغییر دهید یا کمی بعد دوباره سر بزنید.</p>
        </div>
      )}

      {!loading && profiles.length > 0 && (
        <div className="results-grid">
          {profiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              photoUrl={photoUrls[profile.id]}
              matchPercent={viewer ? getCompatibility(viewer, profile).percent : undefined}
            />
          ))}
        </div>
      )}

      <p className="meta" style={{ marginTop: 24 }}>
        پروفایل خودتان را در <Link to="/profile/edit">صفحه پروفایل من</Link> ببینید و ویرایش کنید.
      </p>
    </div>
  );
}
