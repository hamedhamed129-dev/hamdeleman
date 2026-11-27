import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { getProfilePhotoUrls } from '../lib/photos';
import { fetchConversations, type Conversation } from '../lib/messages';
import { formatDateTime } from '../lib/format';
import { supabase } from '../lib/supabase';

export function MessagesPage() {
  const { session } = useAuth();
  const me = session?.user.id;
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    let active = true;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const rows = await fetchConversations(me);
        const urls = await getProfilePhotoUrls(rows.map((row) => row.profile));

        // شمارش پیام‌های خوانده‌نشده
        const counts: Record<string, number> = {};
        for (const row of rows) {
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('recipient_id', me)
            .eq('sender_id', row.profile.id)
            .eq('is_read', false);
          counts[row.profile.id] = count || 0;
        }

        if (!active) return;
        setConversations(rows);
        setPhotoUrls(urls);
        setUnreadCounts(counts);
      } catch (cause) {
        console.error(cause);
        if (active) setError('گفتگوها بارگذاری نشد.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [me]);

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>پیام‌ها</h1>
        <p>گفتگوهای خصوصی شما.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="page-loading">در حال بارگذاری...</div>}

      {!loading && conversations.length === 0 && (
        <div className="empty-state">
          <p>هنوز گفتگویی ندارید.</p>
        </div>
      )}

      {!loading && conversations.length > 0 && (
        <div className="list">
          {conversations.map(({ profile, lastMessage }) => {
            const unread = unreadCounts[profile.id] || 0;
            return (
              <Link key={profile.id} to={`/chat/${profile.id}`} className="list-item" style={{ position: 'relative' }}>
                <div className="avatar">
                  {photoUrls[profile.id] ? (
                    <img src={photoUrls[profile.id]} alt={profile.display_name} />
                  ) : (
                    <span>{profile.display_name.charAt(0)}</span>
                  )}
                </div>
                <div className="list-item-body">
                  <h3 style={{ fontWeight: unread > 0 ? 700 : 500 }}>{profile.display_name}</h3>
                  <p style={{ fontWeight: unread > 0 ? 600 : 400 }}>{lastMessage.body}</p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <span className="list-item-meta">{formatDateTime(lastMessage.created_at)}</span>
                  {unread > 0 && (
                    <span style={{
                      background: '#ef4444',
                      color: 'white',
                      borderRadius: '999px',
                      minWidth: 20,
                      height: 20,
                      fontSize: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 6px',
                      fontWeight: 600,
                    }}>
                      {unread}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}