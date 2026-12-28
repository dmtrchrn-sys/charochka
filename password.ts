import {createClient} from "npm:@supabase/supabase-js@2.121.0"
const headers={"Access-Control-Allow-Origin":"https://dmtrchrn-sys.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers})
 const reply=(status:number)=>Response.json({ok:status===200},{status,headers})
 try{
 const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
 if(!token)return reply(401)
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}})
 const {data:{user},error}=await db.auth.getUser(token)
 if(error||!user)return reply(401)
 const body=await req.json()
 if(body.action==='change'){
 const {current,next}=body
 if(typeof current!=='string'||typeof next!=='string'||next.length<8||next.length>72||current===next||!user.email)return reply(400)
 const client=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}})
 const check=await client.auth.signInWithPassword({email:user.email,password:current})
 if(check.error||check.data.user?.id!==user.id)return reply(401)
 const updated=await db.auth.admin.updateUserById(user.id,{password:next,app_metadata:{temporary_password:false}})
 return reply(updated.error?500:200)
 }
 const {data:admin}=await db.from('members').select('id').eq('id',user.id).eq('admin',true).maybeSingle()
 if(!admin)return reply(403)
 const {memberId}=body
 if(typeof memberId!=='string'||memberId===user.id)return reply(400)
 const {data:member}=await db.from('members').select('id').eq('id',memberId).eq('admin',false).maybeSingle()
 if(!member)return reply(403)
 const password=crypto.randomUUID().replaceAll('-','')+'Aa!'
 const result=await db.auth.admin.updateUserById(member.id,{password,app_metadata:{temporary_password:true}})
 if(result.error)return reply(500)
 return Response.json({password},{headers:{...headers,'Cache-Control':'no-store'}})
 }catch{return reply(400)}
})
