import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {randomBytes, randomUUID} from "node:crypto";
import {existsSync, readFileSync, rmSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createClient} from "@supabase/supabase-js";
import {runFinance} from "./pilot-staging-finance.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const stack = path.join(root, "pilot", ".local-stack");
const network = "fakturas-business-loopback";
const project = "fakturas-business-local";
const origin = "http://127.0.0.1:55321";
const clients = [];
if (process.env.VERCEL || process.env.VERCEL_ENV) throw Error("Disposable loopback validation only");

function command(binary, args, cwd = root) {
  return execFileSync(binary, args, {cwd, encoding:"utf8", stdio:["ignore", "pipe", "pipe"], maxBuffer:16 * 1024 * 1024}).trim();
}

function readJson(name) {
  return JSON.parse(readFileSync(path.join(stack, name), "utf8"));
}

function client(key) {
  const db = createClient(origin, key, {
    auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false, storageKey:randomUUID()},
    global:{fetch:(url, init) => {
      assert.equal(new URL(url instanceof Request ? url.url : url).origin, origin, "Loopback requests only");
      return fetch(url, {...init, redirect:"error"});
    }},
  });
  clients.push(db);
  return db;
}

async function signIn(db, row, password) {
  const {data,error} = await db.auth.signInWithPassword({email:row.email,password});
  assert.ok(!error && data.session, "Synthetic password sign-in failed (" + (error?.code || "no session") + ")");
  assert.equal((await db.auth.getUser()).data.user?.id, row.id);
  const {session_id} = JSON.parse(Buffer.from(data.session.access_token.split(".")[1],"base64url"));
  assert.match(session_id, /^[\da-f]{8}-[\da-f-]{27}$/i);
  return session_id;
}

async function state(db, expected) {
  const {data,error} = await db.rpc("pilot_access_state");
  assert.ok(!error, "Access state RPC failed (" + error?.code + ")");
  assert.equal(data, expected);
}

// Reject existing local projects, including stopped stacks whose durable volumes still exist.
if (existsSync(stack)) throw Error("Use a fresh checkout. The existing pilot stack belongs to another run.");
const context = JSON.parse(command("docker", ["context","inspect"]))[0];
if (!/^(unix:\/\/\/|npipe:\/\/\/)/.test(process.env.DOCKER_HOST || context.Endpoints.docker.Host))
  throw Error("The Docker daemon must use a local socket");
const existing = [
  command("docker", ["ps","--all","--format","{{.Names}}"]),
  command("docker", ["volume","ls","--format","{{.Name}}"]),
  command("docker", ["network","ls","--format","{{.Name}}"]),
].join("\n").split(/\r?\n/);
if (existing.some(n => n === network || n.endsWith("_" + project))) throw Error("Existing local pilot Docker resources found");

let validationError;
try {
  try {
    command(process.execPath, ["scripts/pilot-fixtures.mjs"]);
  } catch (error) {
    // fixture startup captures CLI status (including local keys). Never dump child output.
    const message = String(error.stderr || "").split(/\r?\n/).find(line => line.startsWith("Error: "));
    throw Error("Loopback fixture setup failed" + (message ? " (" + message.slice(0,180).replace(/eyJ[\w.-]+|sb_[\w-]+/g,"[redacted]") + ")" : ""));
  }
  // Confirm Docker actually published the API on loopback, independently of CLI configuration.
  const ports = JSON.parse(command("docker", ["inspect","--format","{{json .NetworkSettings.Ports}}","supabase_kong_" + project]));
  const published = Object.values(ports).flat().filter(Boolean);
  assert.ok(published.some(p => p.HostPort === "55321"), "Supabase API port missing");
  assert.ok(published.every(p => p.HostIp === "127.0.0.1" || p.HostIp === "::1"), "API published outside loopback");
  const key = readJson("client.json").key;
  const rows = new Map(readJson("fixtures.json").map(row => [row.label,row]));
  assert.equal(rows.size,5);
  const sessions = new Set();
  const rotated = new Map();
  for (const name of ["owner","editor","other"]) {
    const row = rows.get(name);
    const initial = client(key);
    await signIn(initial, row, row.password);
    await state(initial,"rotate");
    const password = randomBytes(32).toString("base64url");
    const {error} = await initial.auth.updateUser({password});
    assert.ok(!error, "Password rotation failed (" + error?.code + ")");
    await state(initial,"denied");
    const denied = await initial.rpc("pilot_balances",{w:row.workspace || rows.get("owner").workspace});
    assert.ok(!denied.error && denied.data.length === 0,"Pre-rotation session retained read access");
    const fresh = client(key);
    sessions.add(await signIn(fresh,row,password));
    await state(fresh,"ready");
    rotated.set(name,{fresh,password});
  }
  const second = client(key);
  sessions.add(await signIn(second,rows.get("owner"),rotated.get("owner").password));
  assert.equal(sessions.size,4,"Four independent authenticated sessions required");
  const unenrolled = client(key);
  await signIn(unenrolled,rows.get("unenrolled"),rows.get("unenrolled").password);
  await state(unenrolled,"denied");
  const result = await runFinance({
    owner:rotated.get("owner").fresh,second,editor:rotated.get("editor").fresh,outsider:rotated.get("other").fresh,
    w:rows.get("owner").workspace,otherWorkspace:rows.get("other").workspace,
  });
  console.log(JSON.stringify({environment:"disposable loopback Supabase",rotations:3,independentFinanceSessions:sessions.size,...result}));
} catch (error) {
  validationError = error;
} finally {
  await Promise.allSettled(clients.map(db => db.auth.signOut({scope:"local"})));
  // Only the fresh, specifically named disposable stack is eligible for cleanup.
  if (existsSync(path.join(stack,"supabase","config.toml"))) {
    try { command("supabase",["stop","--no-backup"],stack); }
    catch { throw Error("Disposable Supabase cleanup failed. Inspect the local pilot stack."); }
  }
  if (command("docker",["network","ls","--format","{{.Name}}"]).split(/\r?\n/).includes(network))
    command("docker",["network","rm",network]);
  if (existsSync(stack)) rmSync(stack,{recursive:true});
}
if (validationError) throw validationError;
