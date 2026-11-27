import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { deleteProfile } from '../lib/profiles';
import type { Profile } from '../lib/types';

interface DeleteProfileSectionProps {
  profile: Profile;
}

export function DeleteProfileSection({ profile }: DeleteProfileSectionProps) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteProfile(profile);
      await signOut();
      navigate('/login', { replace: true });
    } catch (cause) {
      console.error('profile delete failed', cause);
      setError('حذف پروفایل انجام نشد. دوباره تلاش کنید.');
      setDeleting(false);
    }
  }

  return (
    <div className="card stack danger-zone">
      <div>
        <h2 className="field-label">حذف پروفایل</h2>
        <p className="meta">
          با حذف پروفایل، عکس‌ها، معرفی صوتی، علاقه‌ها و پیام‌های شما برای همیشه پاک می‌شود. حساب کاربری شما باقی می‌ماند.
        </p>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {confirming ? (
        <div className="row">
          <button type="button" className="btn btn-accent" disabled={deleting} onClick={handleDelete}>
            {deleting ? 'در حال حذف...' : 'بله، پروفایلم حذف شود'}
          </button>
          <button type="button" className="btn btn-ghost" disabled={deleting} onClick={() => setConfirming(false)}>
            انصراف
          </button>
        </div>
      ) : (
        <div>
          <button type="button" className="btn btn-outline" onClick={() => setConfirming(true)}>
            حذف پروفایل من
          </button>
        </div>
      )}
    </div>
  );
}
