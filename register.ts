import {loginEmail} from './login.ts'
import {createClient} from "npm:@supabase/supabase-js@2.121.0"
const headers={"Access-Control-Allow-Origin":"https://dmtrchrn-sys.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers})
 const reply=(status:number)=>Response.json({ok:status===200},{status,headers})
 try{
 const {login,nickname,password,ticket}=await req.json()
 if(typeof login!=="string"||typeof nickname!=="string"||nickname.trim().length<2||nickname.length>28||typeof password!=="string"||password.length<6||password.length>72||typeof ticket!=="string"||ticket.length!==36)return reply(400)
 const email=loginEmail(login)
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}})
 const {data}=await db.rpc("valid_ticket",{ticket})
 if(data!==true)return reply(403)
 const {error}=await db.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{nickname},app_metadata:{club_ticket:ticket}})
 return reply(error?409:200)
 }catch{return reply(400)}
})
