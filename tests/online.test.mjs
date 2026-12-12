import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanPlayerHandle, isValidPlayerHandle, isOnlineConfigured, checkPlayerHandle, claimPlayerHandle } from '../online.mjs';

test('player handles are normalized to the public 3–16 character format', () => {
  assert.equal(cleanPlayerHandle('  Cafe_Owner 23  '), 'cafe_owner23');
  assert.equal(isValidPlayerHandle('ghazamaza_2'), true);
  assert.equal(isValidPlayerHandle('ab'), false);
  assert.equal(isValidPlayerHandle('too-long-player-id-123'), false);
  assert.equal(isValidPlayerHandle('some handle'), false);
  assert.equal(isValidPlayerHandle('فارسی'), false);
});

test('online service remains disabled until a Supabase URL and public key are configured', () => {
  assert.equal(isOnlineConfigured(), false);
});

test('invalid handles are rejected locally without attempting a network request', async () => {
  const result = await checkPlayerHandle('??');
  assert.equal(result.available, false);
  assert.equal(result.code, 'invalid-handle');
  await assert.rejects(() => claimPlayerHandle({ handle: '??', displayName: 'Player', stats: {} }), /شناسه باید/);
});
