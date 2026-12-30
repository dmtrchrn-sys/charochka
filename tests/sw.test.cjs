const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const handlers={},stored=new Map(),deleted=[];let unavailable=false,offline=false,claimed=false,skipped=false;
const cache={addAll:async xs=>{for(const x of xs)stored.set(x,new Response('shell '+x))},put:async(req,res)=>stored.set(req.url,res)};
const caches={open:async()=>cache,keys:async()=>['charochka-160','charochka-185t','unrelated'],delete:async key=>deleted.push(key),match:async req=>stored.get(typeof req==='string'?req:req.url)?.clone()};
const self={registration:{scope:'https://example.test/club/'},clients:{claim:async()=>{claimed=true}},skipWaiting:async()=>{skipped=true},addEventListener:(name,fn)=>{handlers[name]=fn}};
const fetch=async()=>{if(unavailable)return new Response('bad',{status:503});if(offline)throw Error('offline');return new Response('fresh',{status:200})};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'),{self,caches,fetch,AbortController,setTimeout,clearTimeout,Request,Response,Promise});
(async()=>{
 let pending;handlers.install({waitUntil:p=>pending=p});await pending;assert(skipped);
 handlers.activate({waitUntil:p=>pending=p});await pending;assert(claimed);assert.deepEqual(deleted,['charochka-160']);
 const request=new Request('https://example.test/club/app.js?v=club185t');let reply;
 handlers.fetch({request,respondWith:p=>reply=p});assert.equal(await (await reply).text(),'fresh');
 unavailable=true;handlers.fetch({request,respondWith:p=>reply=p});assert.equal(await (await reply).text(),'fresh');
 unavailable=false;
 offline=true;handlers.fetch({request,respondWith:p=>reply=p});assert.equal(await (await reply).text(),'fresh');
 let intercepted=false;handlers.fetch({request:new Request('https://other.test/club/app.js'),respondWith:()=>intercepted=true});assert.equal(intercepted,false);
 console.log('Service worker installation, cache cleanup, network update and offline fallback: OK');
})().catch(e=>{console.error(e);process.exitCode=1});

