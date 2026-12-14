// Run: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMaintenanceError, resolveView } from '../src/lib/maintenance.js';

const view = (maintenance, isAdmin, pathname) => resolveView({ maintenance, isAdmin, pathname });

test('maintenance off shows the app to everyone', () => {
  for (const isAdmin of [null, false, true]) assert.equal(view(false, isAdmin, '/home'), 'app');
});
test('visitors and ordinary users see the maintenance page on every app path', () => {
  for (const p of ['/', '/home', '/wallet', '/register', '/verify', '/forgot-password', '/stream', '/admin', '/loginx']) {
    assert.equal(view(true, false, p), 'maintenance', p);
  }
});
test('administrators keep the app', () => {
  for (const p of ['/admin', '/admin/create-task', '/home']) assert.equal(view(true, true, p), 'admin', p);
});
test('sign in paths stay reachable', () => {
  for (const p of ['/login', '/login/', '/auth/success']) assert.equal(view(true, false, p), 'app', p);
});
test('nothing is shown before the answers arrive', () => {
  assert.equal(view(null, null, '/home'), 'loading');
  assert.equal(view(true, null, '/home'), 'loading');
});
test('only the maintenance 503 counts', () => {
  assert.equal(isMaintenanceError({ response: { status: 503, data: { code: 'MAINTENANCE_MODE' } } }), true);
  assert.equal(isMaintenanceError({ response: { status: 503, data: {} } }), false);
  assert.equal(isMaintenanceError({ response: { status: 401, data: { code: 'MAINTENANCE_MODE' } } }), false);
  assert.equal(isMaintenanceError(new Error('network')), false);
});
