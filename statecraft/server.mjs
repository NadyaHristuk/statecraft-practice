import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createServer,fail,clone,delay,auth,pagination,body,key,replay,ok} from '../mock-core.mjs';
const seed=JSON.parse(readFileSync(new URL('./seed.json',import.meta.url),'utf8'));
export function createStateCraft(){
 let state,cache,transient;
 const reset=()=>{state=clone(seed);cache=new Map();transient=new Set()};reset();
 return createServer(async(req,url)=>{
  const path=url.pathname,method=req.method,s=req.headers['x-mock-scenario']??'M01';
  if(method==='GET'&&path==='/health')return ok({service:'StateCraft mock',localOnly:true});
  if(method==='POST'&&path==='/__test/reset'){reset();return ok({reset:true})}
  if(method==='GET'&&path==='/__test/scenarios')return ok(seed.mockScenarios);
  if(!seed.mockScenarios.some(x=>x.id===s))fail(400,'UNKNOWN_SCENARIO','Unknown X-Mock-Scenario.');
  if(s==='M12')return null;
  if(method==='GET'&&path.startsWith('/courses')){
   if(s==='M02')await delay(2500);else if(s==='M01')await delay(300);else if(s==='M10')await delay(req.headers['x-mock-race']==='A'?1800:200);
   if(s==='M04')return null;
   if(s==='M05'&&!transient.has(path)){transient.add(path);fail(503,'TEMPORARY','Retry this read.')}
   if(s==='M06')fail(429,'RATE_LIMIT','Retry in 5 seconds.');
   if(s==='M07')fail(401,'AUTH_REQUIRED','Simulated expired session.');
   if(s==='M08'&&path!=='/courses')fail(404,'NOT_FOUND','Simulated missing course.');
  }
  if(method==='GET'&&path==='/courses'){
   const q=(url.searchParams.get('q')??'').toLowerCase(),category=url.searchParams.get('category'),level=url.searchParams.get('level');
   if(category&&!['web','ui','testing'].includes(category))fail(400,'INVALID_CATEGORY','Invalid category.');
   if(level&&!['beginner','intermediate'].includes(level))fail(400,'INVALID_LEVEL','Invalid level.');
   const rows=s==='M03'?[]:state.courses.filter(x=>(!q||x.title.toLowerCase().includes(q))&&(!category||x.category===category)&&(!level||x.level===level));
   return ok(pagination(url,rows));
  }
  if(method==='GET'&&path.startsWith('/courses/')){const x=state.courses.find(x=>x.id===path.split('/').at(-1));if(!x)fail(404,'NOT_FOUND','Course not found.');return ok(x)}
  if(path.startsWith('/me/'))auth(req);
  if(method==='GET'&&path==='/me/favorites')return ok({items:state.favorites});
  if(method==='PUT'&&path.startsWith('/me/favorites/')){
   let courseId=path.split('/').at(-1),b=await body(req),k=key(req);if(!state.courses.some(c=>c.id===courseId))fail(404,'NOT_FOUND','Course not found.');
   if(typeof b.desiredSaved!=='boolean')fail(400,'VALIDATION','desiredSaved must be boolean.');
   if(s==='M11')fail(503,'TEMPORARY','Mock favorite write failed.');
   return ok(replay(cache,path,k,{desiredSaved:b.desiredSaved},()=>{state.favorites=state.favorites.filter(f=>f.courseId!==courseId);if(b.desiredSaved)state.favorites.push({courseId,saved:true});return {courseId,saved:b.desiredSaved}}));
  }
  if(method==='GET'&&path==='/me/plan')return ok(state.plan);
  if(method==='PATCH'&&path.startsWith('/me/plan/')){
   let item=state.plan.items.find(x=>x.id===path.split('/').at(-1));if(!item)fail(404,'NOT_FOUND','Plan item not found.');
   let b=await body(req),k=key(req);
   if(!['planned','in_progress','done'].includes(b.status)||typeof b.note!=='string'||b.note.length>500||!Number.isSafeInteger(b.expectedVersion))fail(400,'VALIDATION','Invalid status, note or expectedVersion.');
   return ok(replay(cache,path,k,{status:b.status,note:b.note,expectedVersion:b.expectedVersion},()=>{
    if(s==='M09'&&!transient.has('conflict:'+item.id)){transient.add('conflict:'+item.id);item.version+=1;state.plan.version+=1;item.note='Simulated concurrent edit';}
    if(b.expectedVersion!==item.version)fail(409,'VERSION_CONFLICT','Plan changed.',{current:clone(item),version:item.version});
    item.status=b.status;item.note=b.note;item.version+=1;state.plan.version+=1;return {item:clone(item),version:item.version}
   }));
  }
  fail(404,'NOT_FOUND','Unknown route.');
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url))createStateCraft().listen(8781,'127.0.0.1',()=>console.log('StateCraft demo http://127.0.0.1:8781'));
