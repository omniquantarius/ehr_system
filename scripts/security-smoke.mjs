#!/usr/bin/env node
/**
 * Minimal security smoke script: assumes dev server running on localhost:3000
 * Performs basic checks against /api/test/security (GET + sample POST actions)
 */
import fetch from 'node-fetch';

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

async function main() {
  const base = process.env.BASE_URL || 'http://localhost:3000';
  const results = [];
  // Ensure server is ready
  const ready = await waitForServer(base + '/api/test/security');
  if (!ready) {
    results.push({ name: 'Server readiness', ok: false, error: 'Timed out waiting for /api/test/security' });
  }

  try {
    const getResp = await fetch(base + '/api/test/security');
    results.push({ name: 'Security API availability', ok: getResp.ok });
  } catch (e) {
    results.push({ name: 'Security API availability', ok: false, error: e.message });
  }

  const actions = ['test-encryption', 'test-mfa'];
  for (const action of actions) {
    try {
      const resp = await fetch(base + '/api/test/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-security-smoke': process.env.SECURITY_SMOKE_KEY || 'dev-smoke' },
        body: JSON.stringify({ action })
      });
      results.push({ name: `Action ${action}`, ok: resp.ok, status: resp.status });
    } catch (e) {
      results.push({ name: `Action ${action}`, ok: false, error: e.message });
    }
  }

  const failed = results.filter(r => !r.ok);
  results.forEach(r => console.log(`${r.ok ? '✅' : '❌'} ${r.name}${r.status ? ' ('+r.status+')' : ''}${r.error ? ' :: '+r.error : ''}`));
  if (failed.length) {
    console.error(`\n${failed.length} security smoke checks failed`);
    process.exit(1);
  } else {
    console.log('\nAll security smoke checks passed');
  }
}
main();
