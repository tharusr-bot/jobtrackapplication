import { describe, expect, it } from 'vitest';
import { MAX_PROFILE_PHOTO_BYTES, validateProfilePhoto } from '@/lib/profile-photo';
import { initials } from '@/components/jobs/UserAvatar';

const image = (type: string, size = 100) => new File([new Uint8Array(size)], 'profile', { type });

describe('profile photos', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts %s', type => {
    expect(() => validateProfilePhoto(image(type))).not.toThrow();
  });
  it('rejects unsupported image formats', () => {
    expect(() => validateProfilePhoto(image('image/gif'))).toThrow('JPG, JPEG, PNG, or WebP');
  });
  it('rejects images over 5 MB', () => {
    expect(() => validateProfilePhoto(image('image/png', MAX_PROFILE_PHOTO_BYTES + 1))).toThrow('smaller than 5 MB');
  });
  it('uses at most two initials when no photo exists', () => {
    expect(initials('Tharushi Ranasinghe Mudiyanselage')).toBe('TR');
    expect(initials('')).toBe('JT');
  });
});
