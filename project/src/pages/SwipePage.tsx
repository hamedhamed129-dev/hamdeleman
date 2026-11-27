import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { getProfilePhotoUrls } from '../lib/photos';
import type { Profile } from '../lib/types';

interface SwipeProfile extends Profile {
  photoUrl?: string;
}

export function SwipePage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const me = session?.user.id;

  const [profiles, setProfiles] = useState<SwipeProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startX = useRef(0);

  useEffect(() => {
    if (!me) return;
    loadProfiles();
  }, [me]);

  async function loadProfiles() {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', me)
      .limit(50);

    if (error) {
      console.error(error);
      setLoading(false);
      return;
    }

    const urls = await getProfilePhotoUrls(data || []);
    const withPhotos = (data || []).map((p) => ({
      ...p,
      photoUrl: urls[p.id],
    }));

    setProfiles(withPhotos);
    setCurrentIndex(0);
    setLoading(false);
  }

  function handleTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX;
    setIsDragging(true);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!isDragging) return;
    const currentX = e.touches[0].clientX;
    setDragX(currentX - startX.current);
  }

  function handleTouchEnd() {
    setIsDragging(false);
    if (dragX > 100) {
      handleLike();
    } else if (dragX < -100) {
      handlePass();
    }
    setDragX(0);
  }

  async function handleLike() {
    if (!me || currentIndex >= profiles.length) return;
    const profile = profiles[currentIndex];
    await supabase.from('likes').insert({ liker_id: me, liked_id: profile.id });
    setCurrentIndex((i) => i + 1);
  }

  function handlePass() {
    setCurrentIndex((i) => i + 1);
  }

  function handleMessage() {
    if (currentIndex >= profiles.length) return;
    navigate(`/chat/${profiles[currentIndex].id}`);
  }

  if (loading) return <div className="page-loading">در حال بارگذاری...</div>;
  if (currentIndex >= profiles.length) {
    return (
      <div className="empty-state">
        <p>کاربر دیگری برای نمایش وجود ندارد.</p>
        <button className="btn btn-primary" onClick={loadProfiles}>بارگذاری مجدد</button>
      </div>
    );
  }

  const current = profiles[currentIndex];
  const rotation = dragX / 20;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px', minHeight: '80vh' }}>
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(${dragX}px) rotate(${rotation}deg)`,
          transition: isDragging ? 'none' : 'transform 0.3s',
          width: '100%',
          maxWidth: '380px',
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
          overflow: 'hidden',
          touchAction: 'none',
          marginBottom: '24px',
        }}
      >
        {current.photoUrl ? (
          <img src={current.photoUrl} alt={current.display_name} style={{ width: '100%', height: '320px', objectFit: 'cover' }} />
        ) : (
          <div style={{ width: '100%', height: '320px', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '64px', color: '#999' }}>
            {current.display_name.charAt(0)}
          </div>
        )}
        <div style={{ padding: '16px 20px' }}>
          <h2 style={{ margin: '0 0 4px 0' }}>{current.display_name}</h2>
          <p style={{ margin: '0', color: '#666' }}>{current.city}، {current.country}</p>
          {current.bio && <p style={{ marginTop: '10px', color: '#444', fontSize: '15px' }}>{current.bio}</p>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px' }}>
        <button
          onClick={handlePass}
          style={{ background: '#ff4458', color: 'white', border: 'none', borderRadius: '50%', width: '64px', height: '64px', fontSize: '28px', cursor: 'pointer' }}
        >✕</button>
        <button
          onClick={handleLike}
          style={{ background: '#21d07a', color: 'white', border: 'none', borderRadius: '50%', width: '64px', height: '64px', fontSize: '28px', cursor: 'pointer' }}
        >♥</button>
        <button
          onClick={handleMessage}
          style={{ background: '#3b82f6', color: 'white', border: 'none', borderRadius: '50%', width: '64px', height: '64px', fontSize: '24px', cursor: 'pointer' }}
        >💬</button>
      </div>
    </div>
  );
}