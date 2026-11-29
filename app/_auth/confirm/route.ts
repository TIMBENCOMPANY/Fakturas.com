import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {configured,serverDb} from "@/lib/db/server";
export async function GET(request:Request) {
 const code=new URL(request.url).searchParams.get("code");
 if(!configured()||!code||code.length>1024) redirect("/login?error=link");
 const db=await serverDb();
 const {error}=await db.auth.exchangeCodeForSession(code);
 if(error) redirect("/login?error=link");
 (await cookies()).set("fakturas-login-email","",{path:"/login",maxAge:0});
 redirect("/workspace");
}

