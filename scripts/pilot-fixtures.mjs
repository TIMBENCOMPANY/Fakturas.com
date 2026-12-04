import {execFileSync} from "node:child_process";
import {randomUUID,randomBytes} from "node:crypto";
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createClient} from "@supabase/supabase-js";

const root=fileURLToPath(new URL("../",import.meta.url));
const stack=path.join(root,"pilot",".local-stack");
const target=path.join(stack,"supabase");
const container="supabase_db_fakturas-business-local";
const network="fakturas-business-loopback";
const url="http://127.0.0.1:55321";
if(process.env.VERCEL || process.env.VERCEL_ENV) throw Error("Local fixture command only.");
function run(binary,args,options={}) {
  return execFileSync(binary,args,{cwd:stack,encoding:"utf8",stdio:["pipe","pipe","pipe"],...options});
}
mkdirSync(target,{recursive:true,mode:0o700});
try {
  const context=JSON.parse(run("docker",["context","inspect"]))[0];
  const socket=process.env.DOCKER_HOST || context.Endpoints.docker.Host;
  if(!/^(unix:\/\/\/|npipe:\/\/\/)/.test(socket)) throw Error("The Docker daemon must be a local socket.");
  run("docker",["version","--format","{{.Server.Version}}"]);
  run("supabase",["--version"]);
} catch {
  throw Error("Local Docker with a running daemon and Supabase CLI (tested configuration: 3.4.0) are required. For in-process PostgreSQL coverage, run pnpm test tests/business.");
}
const networks=run("docker",["network","ls","--format","{{.Name}}"]).split(/\r?\n/);
if(!networks.includes(network)) run("docker",["network","create","--driver","bridge","--opt","com.docker.network.bridge.host_binding_ipv4=127.0.0.1",network]);
const networkInfo=JSON.parse(run("docker",["network","inspect",network]))[0];
if(networkInfo.Options?.["com.docker.network.bridge.host_binding_ipv4"]!=="127.0.0.1")
  throw Error("Pilot Docker ports must bind only to loopback.");
const source=path.join(root,"supabase");
const config=readFileSync(path.join(source,"config.toml"),"utf8")
  .replace('project_id = "fakturas-local"','project_id = "fakturas-business-local"')
  .replaceAll("5432","5532").replaceAll(":4187",":4196");
if(!config.includes('project_id = "fakturas-business-local"') || !config.includes("enable_signup = false")) throw Error("Unexpected local stack configuration");
writeFileSync(path.join(target,"config.toml"),config);
for(const folder of ["templates","functions","migrations"]) cpSync(path.join(source,folder),path.join(target,folder),{recursive:true});
const additions=path.join(root,"pilot","migrations");
for(const file of readdirSync(additions).filter(n=>/^\d{3}_.*\.sql$/.test(n)).sort()){
  cpSync(path.join(additions,file),path.join(target,"migrations","20990101"+file.slice(0,3)+"000_"+file.slice(4)));
}
run("supabase",["start","--network-id",network]);
run("supabase",["migration","up","--local"]);
const keys=JSON.parse(run("supabase",["status","-o","json"]));
if(keys.API_URL!==url) throw Error("Refusing any API URL outside the isolated loopback stack");
const publicKey=keys.PUBLISHABLE_KEY || keys.ANON_KEY;
const adminKey=keys.SECRET_KEY || keys.SERVICE_ROLE_KEY;
if(!publicKey || !adminKey) throw Error("Missing loopback Auth keys.");
writeFileSync(path.join(stack,"client.json"),JSON.stringify({key:publicKey}),{mode:0o600});
const admin=createClient(url,adminKey,{auth:{persistSession:false,autoRefreshToken:false}});
const credentialFile=path.join(stack,"fixtures.json");
const rows=existsSync(credentialFile)?JSON.parse(readFileSync(credentialFile,"utf8")):
  ["owner","editor","viewer","other","unenrolled"].map(label=>({
    label,email:label+"@business-pilot.example.invalid",password:randomBytes(24).toString("base64url"),
    workspace:["owner","other"].includes(label)?randomUUID():undefined,
  }));
const save=()=>writeFileSync(credentialFile,JSON.stringify(rows,null,2),{mode:0o600});
save();
for(const row of rows){
  if(!["owner","editor","viewer","other","unenrolled"].includes(row.label) || row.email!==row.label+"@business-pilot.example.invalid") throw Error("Invalid local fixture file");
  if(row.id){
    const {data,error}=await admin.auth.admin.getUserById(row.id);
    if(error || data.user?.email!==row.email) throw Error("Fixture user mismatch. Reconcile the local fixture file and isolated stack.");
  }else{
    const {data,error}=await admin.auth.admin.createUser({email:row.email,password:row.password,email_confirm:true});
    if(error || !data.user) throw Error("Unable to create synthetic account: "+row.label);
    row.id=data.user.id;save();
  }
}
const owner=rows.find(r=>r.label==="owner");
const other=rows.find(r=>r.label==="other");
for(const row of rows){
  if(!/^[0-9a-f-]{36}$/.test(row.id) || (row.workspace && !/^[0-9a-f-]{36}$/.test(row.workspace))) throw Error("Invalid fixture identifiers");
}
// Only the local operator has administrative database or auth access. Application code receives a publishable key.
const sql=["begin;"];
for(const [index,row] of [owner,other].entries()){
  sql.push(`insert into public.workspaces(id,owner_id,name,locale,plan) values('${row.workspace}','${row.id}','Synthetic Business ${index+1}','${index?"ar":"en"}','starter') on conflict(id) do nothing;`);
  sql.push(`insert into private.pilot_price_offers(workspace_id,amount_eur) values('${row.workspace}',${index?15:9}) on conflict do nothing;`);
}
for(const row of rows.filter(r=>r.label!=="unenrolled")){
  const w=row.workspace??owner.workspace;
  if(row.label==="viewer" || row.label==="editor") sql.push(`insert into public.workspace_members values('${w}','${row.id}','${row.label}') on conflict do nothing;`);
  sql.push(`insert into private.pilot_enrollments(user_id,workspace_id) values('${row.id}','${w}') on conflict do nothing;`);
}
sql.push("commit;");
run("docker",["exec","-i",container,"psql","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1"],{input:sql.join("\n")});
console.log("Isolated local pilot ready. Synthetic temporary credentials are in pilot/.local-stack/fixtures.json. Existing participant passwords were preserved.");
