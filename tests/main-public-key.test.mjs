// Key migration (Supabase legacy keys retire in early 2027): the hub pages must use Main's NEW publishable key.
// Run:  node --test tests/main-public-key.test.mjs
// Requirement (written before the change):
//  1. No served file may contain a legacy Supabase JWT ("eyJ....eyJ....").
//  2. Every page that names Main's Supabase host and creates a client uses Main's publishable key.
// The publishable key is public by design (safe in browsers when row-level security is on).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAIN_HOST = "lgrnmiszhhahfcmctmwo.supabase.co";
const MAIN_PUBLISHABLE_KEY = "sb_publishable_E5tO2TvBrU8f1s5djnVOOQ_vk1djyAI";
const LEGACY_JWT = /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/;
const files = readdirSync(root).filter((n) => /\.(html|js)$/.test(n));

test("the public key constant looks like a publishable key", () => {
  assert.match(MAIN_PUBLISHABLE_KEY, /^sb_publishable_[A-Za-z0-9_-]{20,}$/);
});

test("no legacy Supabase JWT is left in any served file", () => {
  const bad = files.filter((n) => LEGACY_JWT.test(readFileSync(join(root, n), "utf8")));
  assert.deepEqual(bad, [], `legacy key text still in: ${bad.join(", ")}`);
});

test("every page that names Main's host and creates a client uses the publishable key", () => {
  const talkers = files.filter((n) => {
    const t = readFileSync(join(root, n), "utf8");
    return t.includes(MAIN_HOST) && /createClient/.test(t);
  });
  assert.ok(talkers.length >= 2, "expected index.html and set-password.html");
  const missing = talkers.filter((n) => !readFileSync(join(root, n), "utf8").includes(MAIN_PUBLISHABLE_KEY));
  assert.deepEqual(missing, [], `no publishable key in: ${missing.join(", ")}`);
});
