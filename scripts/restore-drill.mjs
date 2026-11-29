import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { PDFDocument } from "pdf-lib";

// Both stacks run on the same loopback ports, successively, on a fresh CI runner.
assert.equal(process.env.GITHUB_ACTIONS, "true");
assert.equal(process.env.RUNNER_ENVIRONMENT, "github-hosted");
const url = "http://127.0.0.1:54321";
const sourceId = "fakturas-local";
const targetId = "fakturas-recovery";
const temp = await mkdtemp(path.join(tmpdir(), "fakturas-recovery-"));
const target = path.join(temp, "target");
const bucket = "fakturas-documents";
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const credentials = ["owner", "outsider"].map((name) => ({
  email: name + "@recovery.example.test",
  password: randomUUID(),
}));
const invoice = {
  kind: "invoice", seller: "Recovery studio", sellerAddress: "",
  client: "Example buyer", clientAddress: "", email: "", currency: "USD",
  date: "2026-11-01", due: "2026-11-30", template: "signature",
  accent: "#F5BB48", notes: "",
  items: [{description: "Service", quantity: "2.5", price: "19.99", discount: "10", vat: "20"}],
};
function cli(cwd, ...args) {
  return execFileSync("supabase", args, { cwd, stdio: ["ignore", "pipe", "inherit"] });
}
function keys(cwd) {
  const status = JSON.parse(cli(cwd, "status", "-o", "json"));
  assert.equal(status.API_URL, url);
  return { public: status.PUBLISHABLE_KEY || status.ANON_KEY, admin: status.SERVICE_ROLE_KEY || status.SECRET_KEY };
}
function data(result) {
  assert.equal(result.error?.message, undefined);
  return result.data;
}
async function signIn(key, account) {
  const client = createClient(url, key, options);
  data(await client.auth.signInWithPassword(account));
  return client;
}
async function issue(client, workspace) {
  return data(await client.rpc("issue_document", {
    p_workspace: workspace, p_request: randomUUID(), p_doc: invoice,
  }));
}
async function exported(client, workspace) {
  const snapshot = data(await client.rpc("workspace_export", { w: workspace }));
  delete snapshot.exported_at;
  return snapshot;
}
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
let targetStarting = false;
try {
  const config = await readFile("supabase/config.toml", "utf8");
  assert.match(config, /^project_id = "fakturas-local"$/m);
  await mkdir(path.join(target, "supabase"), { recursive: true });
  for (const dir of ["migrations", "templates", "functions"]) {
    await cp(path.join("supabase", dir), path.join(target, "supabase", dir), { recursive: true });
  }
  await writeFile(path.join(target, "supabase/config.toml"), config.replace('project_id = "' + sourceId + '"', 'project_id = "' + targetId + '"'));
  const sourceKeys = keys(".");
  const admin = createClient(url, sourceKeys.admin, options);
  const accounts = [];
  for (const account of credentials) {
    accounts.push(data(await admin.auth.admin.createUser({ ...account, email_confirm: true })).user);
  }
  const source = await signIn(sourceKeys.public, credentials[0]);
  for (const account of accounts) {
    data(await admin.from("workspaces").insert({ owner_id: account.id, name: account.email.split("@")[0] }));
  }
  const workspace = data(await source.from("workspaces").select("id").single()).id;
  const id = await issue(source, workspace);
  const before = await exported(source, workspace);
  assert.equal(before.documents[0].total_minor, 5398);
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("INV-00001 / USD 53.98");
  const pdfBytes = Buffer.from(await pdf.save());
  const object = workspace + "/" + id + ".pdf";
  data(await source.storage.from(bucket).upload(object, pdfBytes, { contentType: "application/pdf" }));
  const archived = data(await source.storage.from(bucket).download(object));
  const stage = path.join(temp, "source-snapshot");
  await mkdir(path.join(stage, "storage", workspace), { recursive: true, mode: 0o700 });
  await writeFile(path.join(stage, "storage", object), Buffer.from(await archived.arrayBuffer()), { mode: 0o600 });
  const archiveDigest = digest(pdfBytes);
  const archive = execFileSync("docker", ["exec", "supabase_db_" + sourceId,
    "pg_dump", "-U", "supabase_admin", "-d", "postgres", "--format=custom", "--data-only",
    "--table=auth.users", "--table=auth.identities", "--table=public.*", "--table=private.*",
    "--exclude-table-data=private.pdf_render_budget"]);
  await writeFile(path.join(stage, "database.dump"), archive, { mode: 0o600 });
  const inventory = execFileSync("python3", ["scripts/backup-manifest.py", stage, sourceId, process.env.GITHUB_SHA]);
  const snapshot = JSON.parse(inventory);
  assert.equal(snapshot.databaseSha256, digest(archive));
  assert.deepEqual(snapshot.objects, [{ key: object, sha256: archiveDigest }]);
  await writeFile(path.join(stage, "snapshot.json"), inventory, { mode: 0o600 });
  const identity = path.join(temp, "recovery-identity");
  execFileSync("age-keygen", ["-o", identity], { stdio: "ignore" });
  const recipient = execFileSync("age-keygen", ["-y", identity], {encoding: "utf8"}).trim();
  const sealed = path.join(temp, "snapshot.tar.age");
  execFileSync("bash", ["scripts/seal-backup.sh", stage, recipient, sealed]);
  const offsite = path.join(temp, "simulated-offsite");
  await mkdir(offsite, { mode: 0o700 });
  const stored = path.join(offsite, "snapshot.tar.age");
  await cp(sealed, stored);
  assert.equal(digest(await readFile(stored)), digest(await readFile(sealed)));
  await rm(sealed);
  await rm(stage, { recursive: true });
  const started = Date.now();
  const damaged = await readFile(stored);
  damaged[damaged.length - 1] ^= 1;
  assert.throws(() => execFileSync("age", ["-d", "-i", identity], {input: damaged, stdio: ["pipe", "ignore", "pipe"]}));
  const restored = path.join(temp, "retrieved");
  await mkdir(restored, { mode: 0o700 });
  const decrypted = path.join(temp, "retrieved.tar");
  execFileSync("age", ["-d", "-i", identity, "-o", decrypted, stored]);
  execFileSync("tar", ["-C", restored, "-xf", decrypted]);
  const manifest = JSON.parse(await readFile(path.join(restored, "snapshot.json"), "utf8"));
  assert.deepEqual(manifest, snapshot);
  const databasePath = path.join(restored, "database.dump");
  const archivePath = path.join(restored, "storage", object);
  assert.equal(digest(await readFile(databasePath)), manifest.databaseSha256);
  assert.equal(digest(await readFile(archivePath)), manifest.objects[0].sha256);
  console.log("Recovered the encrypted backup from simulated offsite storage, rejected modified ciphertext and verified the complete manifest.");
  cli(".", "stop");
  targetStarting = true;
  cli(target, "start");
  const recoveryKeys = keys(target);
  const targetAdmin = createClient(url, recoveryKeys.admin, options);
  assert.deepEqual(data(await targetAdmin.from("workspaces").select("id")), []);
  execFileSync("docker", ["exec", "-i", "supabase_db_" + targetId, "pg_restore",
    "-U", "supabase_admin", "-d", "postgres", "--single-transaction", "--data-only",
    "--disable-triggers", "--exit-on-error"], { input: await readFile(databasePath) });
  const owner = await signIn(recoveryKeys.public, credentials[0]);
  const outsider = await signIn(recoveryKeys.public, credentials[1]);
  assert.deepEqual(await exported(owner, workspace), before);
  assert.deepEqual(data(await outsider.from("documents").select("id").eq("id", id)), []);
  assert.equal(data(await targetAdmin.storage.getBucket(bucket)).public, false);
  assert.deepEqual(data(await owner.storage.from(bucket).list(workspace)), []);
  data(await owner.storage.from(bucket).upload(object, await readFile(archivePath), {contentType: "application/pdf"}));
  const recovered = Buffer.from(await data(await owner.storage.from(bucket).download(object)).arrayBuffer());
  assert.equal(digest(recovered), archiveDigest);
  assert.equal((await PDFDocument.load(recovered)).getPageCount(), 1);
  assert.ok((await outsider.storage.from(bucket).download(object)).error);
  const nextId = await issue(owner, workspace);
  assert.deepEqual(data(await owner.from("documents").select("number,total_minor").eq("id", nextId).single()),
    {number: "INV-00002", total_minor: 5398});
  console.log("Recovered two identities and workspaces, exact invoice and audit export, next invoice number, and SHA-256 verified private PDF. Cross-tenant checks passed.");
  console.log("Isolated recovery and verification duration: " + Math.ceil((Date.now() - started) / 1000) + " seconds.");
} finally {
  try {
    if (targetStarting) cli(target, "stop", "--no-backup");
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
