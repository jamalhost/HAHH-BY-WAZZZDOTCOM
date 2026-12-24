import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectAnnouncementMediaKind,
  sanitizeAnnouncementMediaUrl,
} from './announcementMedia.ts';
import { validateImageFile } from './socialValidation.ts';
import { validateAvatarUploadMeta } from './ecosystemLogic.ts';

test('announcement media URL sanitizer accepts safe https and compressed data images only', () => {
  assert.deepEqual(sanitizeAnnouncementMediaUrl(''), { valid: true, url: '', mediaType: '' });

  const imgHttps = sanitizeAnnouncementMediaUrl('https://cdn.example.com/banner.jpg');
  assert.equal(imgHttps.valid, true);
  assert.equal(imgHttps.mediaType, 'image');

  const vidHttps = sanitizeAnnouncementMediaUrl('https://cdn.example.com/promo.mp4?v=1');
  assert.equal(vidHttps.valid, true);
  assert.equal(vidHttps.mediaType, 'video');

  const dataImg = sanitizeAnnouncementMediaUrl('data:image/webp;base64,UklGRh4AAABXRUJQVlA4');
  assert.equal(dataImg.valid, true);
  assert.equal(dataImg.mediaType, 'image');

  assert.equal(sanitizeAnnouncementMediaUrl('javascript:alert(1)').valid, false);
  assert.equal(sanitizeAnnouncementMediaUrl('http://insecure.example.com/a.jpg').valid, false);
  assert.equal(sanitizeAnnouncementMediaUrl('data:text/html;base64,PGgxPg==').valid, false);
  assert.equal(
    sanitizeAnnouncementMediaUrl(`data:image/webp;base64,${'A'.repeat(320_005)}`).valid,
    false
  );
  assert.equal(
    sanitizeAnnouncementMediaUrl(`https://example.com/${'a'.repeat(605)}`).valid,
    false
  );
});

test('announcement media file detector validates images and videos cleanly', () => {
  assert.deepEqual(
    detectAnnouncementMediaKind({ name: 'poster.png', type: 'image/png', size: 200_000 }),
    { valid: true, kind: 'image' }
  );
  assert.deepEqual(
    detectAnnouncementMediaKind({ name: 'opening.mp4', type: 'video/mp4', size: 4_000_000 }),
    { valid: true, kind: 'video' }
  );
  assert.deepEqual(
    detectAnnouncementMediaKind({ name: 'photo.jpg', type: '', size: 150_000 }),
    { valid: true, kind: 'image' }
  );
  assert.equal(
    detectAnnouncementMediaKind({ name: 'malware.exe', type: 'application/octet-stream', size: 100 }).valid,
    false
  );
  assert.equal(
    detectAnnouncementMediaKind({ name: 'huge.mp4', type: 'video/mp4', size: 30 * 1024 * 1024 }).valid,
    false
  );
});

test('gallery avatar validation supports mobile empty MIME and image/jpg while blocking unsafe files', () => {
  assert.equal(validateImageFile({ name: 'IMG_001.jpg', type: '', size: 120_000 }).valid, true);
  assert.equal(validateImageFile({ name: 'gallery_photo', type: 'image/jpeg', size: 120_000 }).valid, true);
  assert.equal(validateImageFile({ name: 'bad.svg', type: 'image/svg+xml', size: 1200 }).valid, false);
  assert.equal(validateImageFile({ name: 'shell.php', type: 'image/png', size: 1200 }).valid, false);

  assert.equal(validateAvatarUploadMeta({ name: 'IMG_002.JPG', type: '', size: 120_000 }).valid, true);
  assert.equal(validateAvatarUploadMeta({ name: 'picked', type: 'image/jpg', size: 120_000 }).valid, true);
  assert.equal(validateAvatarUploadMeta({ name: 'shell.php', type: 'image/png', size: 1200 }).valid, false);
});
