import { useEffect, useState } from 'react';
import { ProfileCard } from '../components/ProfileCard';
import { useAuth } from '../lib/auth';
import { getProfilePhotoUrls } from '../lib/photos';
import type { Profile } from '../lib/types';
import { fetchLikeLists } from '../lib/social';
import { supabase } from '../lib/supabase';

export function LikesPage() {
  const { session } = useAuth();
  const me = session?.user.id;
  const [sent, setSent] = useState<Profile[]>([]);
  const [received, setReceived] = useState<Profile[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    let active = true;

    const markAsSeen = async () => {
      await supabase
        .from('likes')
        .update({ seen: true })
        .eq('to_user', me)
        .eq('seen', false);
    };

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const lists = await fetchLikeLists(me);
        const urls = await getProfilePhotoUrls([...lists.sent, ...lists.received]);
        if (!active) return;
        setSent(lists.sent);
        setReceived(lists.received);
        setPhotoUrls(urls);
        await markAsSeen();
      } catch (cause) {
        console.error('likes load failed', cause);
        if (active) setError('فهرست علاقه‌ها بارگذاری نشد. دوباره تلاش کنید.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [me]);

  const sentIds = new Set(sent.map((profile) => profile.id));
  const matchedIds = new Set(received.filter((profile) => sentIds.has(profile.id)).map((profile) => profile.id));

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>علاقه‌ها</h1>
        <p>پروفایل‌هایی که پسندیده‌اید و کسانی که شما را پسندیده‌اند.</p>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <div className="page-loading">در حال بارگذاری...</div>}

      {!loading && !error && (
        <>
          <h2 className="section-title">شما پسندیده‌اید</h2>
          {sent.length === 0 ? (
            <p className="meta">هنوز پروفایلی را نپسندیده‌اید.</p>
          ) : (
            <div className="results-grid">
              {sent.map((profile) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  photoUrl={photoUrls[profile.id]}
                  badge={matchedIds.has(profile.id) ? 'هم‌پسند' : undefined}
                />
              ))}
            </div>
          )}

          <h2 className="section-title">شما را پسندیده‌اند</h2>
          {received.length === 0 ? (
            <p className="meta">هنوز کسی شما را نپسندیده است.</p>
          ) : (
            <div className="results-grid">
              {received.map((profile) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  photoUrl={photoUrls[profile.id]}
                  badge={matchedIds.has(profile.id) ? 'هم‌پسند' : undefined}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}