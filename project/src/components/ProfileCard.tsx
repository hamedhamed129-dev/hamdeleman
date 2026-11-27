import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { calcAge, GENDER_LABELS } from '../lib/format';
import type { Profile } from '../lib/types';

interface ProfileCardProps {
  profile: Profile;
  photoUrl?: string;
  badge?: string;
  matchPercent?: number;
}

export function ProfileCard({ profile, photoUrl, badge, matchPercent }: ProfileCardProps) {
  return (
    <Link to={`/people/${profile.id}`} className="profile-card">
      {badge && <span className="badge">{badge}</span>}
      <div className="profile-card-photo">
        {photoUrl ? <img src={photoUrl} alt={profile.display_name} loading="lazy" /> : <span>{profile.display_name.charAt(0)}</span>}
      </div>
      <div className="profile-card-body">
        <h3>{profile.display_name}</h3>
        <p>{GENDER_LABELS[profile.gender]}، {calcAge(profile.birth_year)} ساله</p>
        <p>{profile.city}، {profile.country}</p>
        {matchPercent !== undefined && (
          <span className="match-pill">
            <Icon name="heart" size={12} />
            {matchPercent}٪ تطابق
          </span>
        )}
      </div>
    </Link>
  );
}
