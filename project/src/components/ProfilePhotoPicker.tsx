import type { ChangeEvent } from 'react';
import { ALLOWED_PHOTO_TYPES, MAX_PROFILE_PHOTOS } from '../lib/photos';

export interface PickerPhoto {
  key: string;
  url: string;
}

interface ProfilePhotoPickerProps {
  photos: PickerPhoto[];
  onSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (key: string) => void;
}

export function ProfilePhotoPicker({ photos, onSelect, onRemove }: ProfilePhotoPickerProps) {
  const canAddMore = photos.length < MAX_PROFILE_PHOTOS;
  return (
    <div className="stack">
      <span className="field-label">عکس‌های پروفایل</span>
      <div className="photo-gallery">
        {photos.map((photo, index) => (
          <div key={photo.key} className="photo-gallery-item">
            <img src={photo.url} alt={`عکس ${index + 1}`} />
            {index === 0 && <span className="photo-gallery-cover">عکس اصلی</span>}
            <button
              type="button"
              className="photo-gallery-remove"
              aria-label={`حذف عکس ${index + 1}`}
              onClick={() => onRemove(photo.key)}
            >
              ×
            </button>
          </div>
        ))}
        {canAddMore && (
          <label className="photo-gallery-add">
            <span>+</span>
            <span className="meta">افزودن عکس</span>
            <input
              type="file"
              multiple
              accept={ALLOWED_PHOTO_TYPES.join(',')}
              onChange={onSelect}
            />
          </label>
        )}
      </div>
      <span className="meta">
        تا {MAX_PROFILE_PHOTOS} عکس، هر کدام JPEG، PNG یا WEBP تا ۵ مگابایت. عکس اول به عنوان عکس اصلی نمایش داده می‌شود.
      </span>
    </div>
  );
}
