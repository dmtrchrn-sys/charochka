import {loginEmail} from './login.ts'
import {createClient} from "npm:@supabase/supabase-js@2.121.0"
const headers={"Access-Control-Allow-Origin":"https://dmtrchrn-sys.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers})
 const reply=(status:number)=>Response.json({ok:status===200},{status,headers})
 try{
 const {login,password,ticket}=await req.json()
 if(typeof login!=="string"||typeof password!=="string"||password.length<6||password.length>72||typeof ticket!=="string"||ticket.length!==36)return reply(400)
 const nickname=login.normalize("NFC")
 const email=loginEmail(nickname)
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}})
 const {data:id,error:prepareError}=await db.rpc("prepare_signup",{p_ticket:ticket,p_email:email,p_name:nickname})
 if(prepareError)return reply(500)
 if(!id)return reply(403)
 const {error}=await db.auth.admin.createUser({id,email,password,email_confirm:true,user_metadata:{nickname}})
 if(!error)return reply(200)
 if(error.code==="email_exists"||error.code==="user_already_exists")return reply(409)
 if(error.code==="weak_password")return reply(422)
 return reply(500)
 }catch{return reply(400)}
})
