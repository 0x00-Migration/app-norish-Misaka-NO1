import assert from 'node:assert/strict';
import test from 'node:test';
import { parseValkeyUrl } from '../.acde/backend/runtime/norish/packages/shared-server/src/valkey/url.js';

test('private Unix socket is passed as an ioredis path', () => {
  assert.deepEqual(parseValkeyUrl('valkey+unix:///run/user/1000/acde/v.sock'), {
    path: '/run/user/1000/acde/v.sock',
  });
});

test('encoded socket paths preserve spaces and Unicode', () => {
  assert.deepEqual(parseValkeyUrl('valkey+unix:///tmp/' + encodeURIComponent('家庭 菜谱') + '/v.sock'), {
    path: '/tmp/家庭 菜谱/v.sock',
  });
});

test('invalid socket addresses do not become TCP connections', () => {
  for (const url of [
    'valkey+unix://remote/tmp/v.sock',
    'valkey+unix:///',
    'valkey+unix:///tmp/v.sock?db=1',
    'valkey+unix:///tmp/v.sock#fragment',
    'valkey+unix:///tmp/v%00.sock',
  ]) {
    assert.throws(() => parseValkeyUrl(url), undefined, url);
  }
});

test('existing TCP credentials, database and TLS are retained', () => {
  assert.deepEqual(parseValkeyUrl('valkeys://user:p%40ss@localhost:6380/2'), {
    host: 'localhost', port: 6380, username: 'user', password: 'p@ss', db: 2, tls: {},
  });
});
