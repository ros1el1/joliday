import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
import { blank, uid, personal } from "./data.js";
const db = new PGlite();
await db.exec(
  "create role anon;create role authenticated;create schema auth;create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;",
);
await db.exec(fs.readFileSync("schema.sql", "utf8"));
const owner = uid(),
  guest = uid();
const login = (id) => db.exec("set test.uid='" + id + "'");
async function call(action, payload = {}) {
  return (
    await db.query("select public.joliday($1,$2::jsonb) as result", [
      action,
      JSON.stringify(payload),
    ])
  ).rows[0].result;
}
await login(owner);
let t = {
  ...blank(),
  owner,
  mode: "Host",
  members: { [owner]: personal("Organizer") },
  plans: [{ title: "Walk", notes: "Private" }],
};
await call("create", t);
let { code } = (await call("load")).trips[0];
await login("");
let preview = await call("preview", { code });
assert(!JSON.stringify(preview).includes("Private"));
await login(guest);
assert.equal((await call("load")).trips.length, 0);
await call("join", { code, rsvp: "Going", member: personal("Guest") });
let x = (await call("load")).trips[0];
assert.equal(x.code, null);
await assert.rejects(call("save", { ...x, plans: [] }), /Organizer/);
x.members[guest].rsvp = "Tentative";
await call("save", x);
await login(owner);
let y = (await call("load")).trips[0];
assert.equal(y.members[guest].rsvp, "Tentative");
await call("save", { ...y, mode: "Collaborate" });
await login(guest);
x = (await call("load")).trips[0];
await call("save", { ...x, plans: [] });
await assert.rejects(call("save", x), /changed/);
await login(owner);
y = (await call("load")).trips[0];
assert.deepEqual(y.plans, []);
await call("revoke", y);
await login("");
await assert.rejects(call("preview", { code }), /unavailable/);
await assert.rejects(call("load"), /Sign in/);
console.log("Database checks passed");
await db.close();
