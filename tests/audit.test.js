import { test } from "node:test";
import assert from "node:assert/strict";
import * as a from "../audit.js";

const all = (l) => new Set(l.map(([id]) => id));

test("both scores go from 0 to 100", () => {
  assert.equal(a.exposure(new Set()), 0);
  assert.equal(a.exposure(all(a.DETAILS)), 100);
  assert.equal(a.defence(new Set()), 0);
  assert.equal(a.defence(all(a.DEFENCES)), 100);
});

test("the plan has the heaviest point first and nothing that is done", () => {
  const p = a.plan(new Set(["phone", "name"]), new Set(["unique"]));
  assert.match(p[0], /two-step login/);
  assert.match(p[1], /number/);
  assert.ok(!p.some((t) => /use twice/.test(t)));
  assert.equal(a.plan(new Set(), all(a.DEFENCES)).length, 0);
});

test("every point has a text in the plan", () => {
  for (const t of a.plan(all(a.DETAILS), new Set())) assert.ok(t && t.length > 10);
});

test("user names are cleaned before they go into a link", () => {
  assert.equal(a.cleanUser(" @sana.k "), "sana.k");
  assert.equal(a.cleanUser("x/../?q=<b>"), "x..qb");
  for (const [, link] of a.PLATFORMS) assert.ok(new URL(link("sana")).protocol === "https:");
});

test("GitHub: public fields are found, their content is not kept", async () => {
  const get = async () => ({ ok: true, status: 200, json: async () => ({ name: "Sana", email: null, location: "Lahore", company: "" }) });
  const r = await a.checkGitHub("sana", get);
  assert.deepEqual([...r.seen], ["name", "place"]);
  assert.ok(!JSON.stringify([...r.seen]).includes("Lahore"));
});

test("GitHub: no account, limit and failure are told apart", async () => {
  const with_ = (status) => async () => ({ ok: false, status });
  assert.equal((await a.checkGitHub("x", with_(404))).state, "none");
  assert.equal((await a.checkGitHub("x", with_(403))).state, "limit");
  assert.equal((await a.checkGitHub("x", with_(500))).state, "error");
});

test("Gravatar gets a hash, never the address", async () => {
  const u = await a.gravatarUrl(" Me@Example.com ");
  assert.equal(u, await a.gravatarUrl("me@example.com"));
  assert.match(u, /avatar\/[0-9a-f]{64}\?/);
  assert.ok(!u.includes("example"));
});

test("the report says what was marked", () => {
  const t = a.report({ seen: new Set(["email"]), on: new Set(), date: "1 January 2027" });
  assert.match(t, /14 of 100 \(Low\)/);
  assert.match(t, /- Email address/);
});
