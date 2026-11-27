import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

export function Navbar() {
  const { session, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  const me = session?.user.id;

  useEffect(() => {
    if (!me) {
      setUnreadCount(0);
      return;
    }

    async function loadUnread() {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('recipient_id', me)
        .eq('is_read', false);
      setUnreadCount(count ?? 0);
    }

    loadUnread();

    const channel = supabase
      .channel('unread-messages')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` },
        () => loadUnread(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [me]);

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  return (
    <header className="navbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'inherit' }}>
        <img src="/logo.svg" alt="همدل من" width="36" height="36" />
        <span style={{ fontWeight: 700 }}>همدل من</span>
      </Link>

      <nav style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
        {session ? (
          <>
            <Link to="/">سوایپ</Link>
            <Link to="/likes">علاقه‌ها</Link>
            <Link to="/messages" style={{ position: 'relative' }}>
              پیام‌ها
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: -8,
                  right: -12,
                  background: '#ef4444',
                  color: 'white',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                  padding: '2px 6px',
                  minWidth: 18,
                  textAlign: 'center',
                }}>
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link to="/profile/edit">پروفایل من</Link>
            {isAdmin && <Link to="/admin">مدیریت</Link>}
            <button onClick={handleSignOut} className="btn btn-ghost">خروج</button>
          </>
        ) : (
          <>
            <Link to="/login">ورود</Link>
            <Link to="/signup">ثبت‌نام</Link>
          </>
        )}
      </nav>
    </header>
  );
}