import test from "node:test";
import assert from "node:assert/strict";
import { createYesToniteServer } from "../src/server.js";
import {
  evaluateFirstMessageBurst,
  resetStateForTests,
  runGeoQuery,
} from "../src/engine.js";

test("geo-query uses parameterized PostGIS ST_DWithin and filters by radius", () => {
  resetStateForTests();
  const small = runGeoQuery({
    scenario: "london",
    radiusKm: 5,
    sort: "out_tonight",
    rateLimitPerMin: 5,
  });
  const large = runGeoQuery({
    scenario: "london",
    radiusKm: 25,
    sort: "out_tonight",
    rateLimitPerMin: 5,
  });

  assert.match(small.sql, /ST_DWithin/);
  assert.match(small.sql, /\$1/);
  assert.match(small.sql, /\$2/);
  assert.match(small.sql, /\$3/);
  assert.ok(small.members.every((m) => m.approxKm <= 5));
  assert.ok(large.members.length >= small.members.length);
  assert.ok(small.metrics.speedupX > 20);
});

test("first-message rate limiter blocks new-account burst with 429 while keeping replies unlimited", () => {
  resetStateForTests();
  const replyRes = evaluateFirstMessageBurst({
    accountId: "usr_verified_1",
    accountAgeHours: 120,
    isReply: true,
    messageCount: 15,
    rateLimitPerMin: 5,
    sampleMessage: "See you at 9pm in Soho!",
  });
  assert.equal(replyRes.allowed, true);
  assert.equal(replyRes.httpStatus, 200);

  const spamRes = evaluateFirstMessageBurst({
    accountId: "usr_spammer_99",
    accountAgeHours: 1,
    isReply: false,
    messageCount: 7,
    rateLimitPerMin: 5,
    sampleMessage: "Check out t.me/vip_tonight",
  });
  assert.equal(spamRes.allowed, false);
  assert.equal(spamRes.httpStatus, 429);
  assert.equal(spamRes.quarantined, true);
  assert.ok(spamRes.riskScore >= 85);
});

test("HTTP server enforces security headers, CSRF origin check, prototype pollution, path traversal, and moderation audit", async () => {
  resetStateForTests();
  const server = createYesToniteServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. GET / security headers
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.equal(homeRes.headers.get("x-frame-options"), "DENY");
    assert.equal(homeRes.headers.get("x-content-type-options"), "nosniff");
    assert.ok(homeRes.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"));

    // 2. Path traversal rejected
    const travRes = await fetch(`${baseUrl}/..%2F..%2Fetc/passwd`);
    assert.equal(travRes.status, 400);

    // 3. Cross-site Origin blocked (CSRF)
    const csrfRes = await fetch(`${baseUrl}/api/geo-query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example",
      },
      body: JSON.stringify({ scenario: "london", radiusKm: 15, sort: "out_tonight", rateLimitPerMin: 5 }),
    });
    assert.equal(csrfRes.status, 403);

    // 4. Prototype pollution rejected
    const protoRes = await fetch(`${baseUrl}/api/geo-query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: baseUrl,
      },
      body: '{"__proto__":{"polluted":true}}',
    });
    assert.equal(protoRes.status, 400);

    // 5. Moderation action updates queue & writes audit entry
    const modRes = await fetch(`${baseUrl}/api/moderation/action`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: baseUrl,
      },
      body: JSON.stringify({
        scenario: "london",
        accountId: "usr_91f2a",
        action: "shadow_mute",
        moderatorNote: "Confirmed copy-paste spam burst",
      }),
    });
    assert.equal(modRes.status, 200);
    const modJson = (await modRes.json()) as { outcome: { item: { status: string }; auditEntry: { action: string } } };
    assert.equal(modJson.outcome.item.status, "Shadow-Muted");
    assert.equal(modJson.outcome.auditEntry.action, "Shadow-Muted");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
