const $=id=>document.getElementById(id);
const {api}=await fetch('/config.json').then(r=>r.json());
const content=$('content'),pages=$('pages'),scenario=$('scenario');
const config={member:true, view:'catalog',detail:'',generation:0,request:null,timer:null,rateUntil:0,rateTimer:null,race:0};
const cache=new Map(),favorites=new Set(),pending=new Set(),drafts=new Map();
let displayed=null;
function node(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el}
function button(text,fn,primary=false){const b=node('button',text,primary?'primary':'');b.type='button';b.addEventListener('click',fn);return b}
function status(message='',kind=''){const el=$('notice');el.textContent=message;el.dataset.kind=kind}
function busy(value){content.setAttribute('aria-busy',String(value))}
function online(){return navigator.onLine&&scenario.value!=='M12'}
function setRetry(){const seconds=Math.ceil((config.rateUntil-Date.now())/1000);$('retry').disabled=seconds>0;$('retry').textContent=seconds>0?'Retry in '+seconds+'s':'Refresh'}
function lockRate(seconds){config.rateUntil=Date.now()+seconds*1000;clearInterval(config.rateTimer);setRetry();config.rateTimer=setInterval(()=>{setRetry();if(Date.now()>=config.rateUntil)clearInterval(config.rateTimer)},200)}
function pause(ms,signal){return new Promise((resolve,reject)=>{if(signal?.aborted)return reject(signal.reason);const abort=()=>{clearTimeout(t);reject(signal.reason)};const t=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve()},ms);signal?.addEventListener('abort',abort,{once:true})})}
class ApiError extends Error{constructor(status,data,retry){super(data?.message||'Request failed');this.status=status;this.data=data;this.retry=retry}}
async function request(path,{method='GET',body,signal,key,mode=scenario.value,race}={}){
 const headers={'X-Mock-Scenario':mode};if(config.member)headers.Authorization='Bearer demo-member';
 if(body){headers['Content-Type']='application/json';headers['Idempotency-Key']=key}
 if(race)headers['X-Mock-Race']=race;
 const r=await fetch(api+path,{method,headers,signal,body:body&&JSON.stringify(body)});
 const data=await r.json();if(!r.ok)throw new ApiError(r.status,data,Number(r.headers.get('Retry-After'))||5);return data
}
async function read(path,signal,mode,race){
 for(let attempt=0;;attempt++)try{return await request(path,{signal,mode,race})}catch(e){
  if(signal.aborted||attempt>=2||!online()||(e instanceof ApiError&&e.status<500))throw e;
  await pause(250*(attempt+1),signal)
 }
}
function filters(){const p=new URLSearchParams(location.search);return {q:p.get('q')||'',category:p.get('category')||'',level:p.get('level')||'',page:Math.max(1,Number(p.get('page'))||1)}}
function filterURL(page=1){const p=new URLSearchParams();for(const id of ['search','category','level']){const val=$(id).value.trim();if(val)p.set(id==='search'?'q':id,val)}if(page>1)p.set('page',String(page));return '/'+(p.size?'?'+p:'')}
function syncFilters(){const f=filters();$('search').value=f.q;$('category').value=f.category;$('level').value=f.level}
function route(view,detail='',replace=false){clearTimeout(config.timer);const url=new URL(location.href);if(view==='catalog'){url.searchParams.delete('view');url.searchParams.delete('id')}else{url.searchParams.set('view',view);if(detail)url.searchParams.set('id',detail);else url.searchParams.delete('id')}history[replace?'replaceState':'pushState']({},'',url);load()}
function readRoute(){const p=new URLSearchParams(location.search);config.view=['favorites','plan','detail'].includes(p.get('view'))?p.get('view'):'catalog';config.detail=p.get('id')||'';syncFilters();$('filters').hidden=config.view!=='catalog';$('heading').textContent={catalog:'Course catalog',favorites:'Saved courses',plan:'Learning plan',detail:'Course details'}[config.view];$('intro').textContent={catalog:'Explore practical modules and build your learning plan.',favorites:'Your saved modules, ready when you are.',plan:'Review your progress and update your notes.',detail:'Explore the module and save it for later.'}[config.view];for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-current',b.dataset.view===config.view?'page':'false')}
function showMessage(message){content.replaceChildren(node('div',message,'panel'));pages.replaceChildren()}
function favoriteButton(id){
 const b=button(favorites.has(id)?'Remove saved':'Save course',()=>toggleFavorite(id));b.dataset.favorite=id;updateButton(b);return b
}
function updateButton(b){const id=b.dataset.favorite;b.textContent=favorites.has(id)?'Remove saved':'Save course';b.setAttribute('aria-pressed',String(favorites.has(id)));b.disabled=!config.member||pending.has(id)||!online()}
function updateButtons(){document.querySelectorAll('[data-favorite]').forEach(updateButton)}
function card(course){const div=node('article',undefined,'card');div.append(node('div',course.category+' · '+course.level,'meta'),node('h2',course.title),node('p',course.durationMinutes+' min'));const acts=node('div',undefined,'actions');acts.append(button('View details',()=>route('detail',course.id)),favoriteButton(course.id));div.append(acts);return div}
function renderCatalog(data){
 const current=filters();const grid=node('div',undefined,'grid');for(const item of data.items)grid.append(card(item));content.replaceChildren(node('p',data.total+' courses found'),grid);if(!data.items.length)grid.append(node('div','No courses match these filters.','panel'));pages.replaceChildren();const last=Math.max(1,Math.ceil(data.total/data.limit));const prev=button('Previous',()=>navigateFilter(current.page-1));prev.disabled=current.page<=1;const next=button('Next',()=>navigateFilter(current.page+1));next.disabled=current.page>=last;pages.append(prev,node('span','Page '+current.page+' of '+last),next)
}
function renderDetail(course){const p=node('section',undefined,'panel');p.append(node('p',course.category+' · '+course.level),node('h2',course.title),node('p',course.description),node('p',course.durationMinutes+' minutes'),favoriteButton(course.id),button('Back to catalog',()=>route('catalog')));content.replaceChildren(p);pages.replaceChildren()}
function renderFavorites(data){const grid=node('div',undefined,'grid');for(const item of data)grid.append(card(item));content.replaceChildren(grid);if(!data.length)showMessage('You have no saved courses.');pages.replaceChildren()}
function renderPlan(data){
 const list=node('section',undefined,'plan');
 for(const item of data.items){
  let draft=drafts.get(item.id);if(!draft){draft={status:item.status,note:item.note,version:item.version};drafts.set(item.id,draft)}
  const div=node('form',undefined,'panel');div.dataset.plan=item.id;div.append(node('h2','Course '+item.courseId),node('p','Server version '+item.version));
  const state=node('select');state.id='status-'+item.id;for(const val of ['planned','in_progress','done']){const o=node('option',val.replace('_',' '));o.value=val;state.append(o)}state.value=draft.status;
  const note=node('textarea');note.id='note-'+item.id;note.maxLength=500;note.value=draft.note;
  const sl=node('label','Status','field');sl.htmlFor=state.id;sl.append(state);const nl=node('label','Learning note','field');nl.htmlFor=note.id;nl.append(note);
  state.onchange=()=>draft.status=state.value;note.oninput=()=>draft.note=note.value;
  const save=button('Save changes',()=>savePlan(item.id,draft,div),true);save.disabled=!online()||pending.has(item.id);div.addEventListener('submit',e=>e.preventDefault());div.append(sl,nl,save);
  if(draft.conflict)showConflict(div,draft,item.id);list.append(div);
 }
 content.replaceChildren(list);pages.replaceChildren()
}
function showConflict(div,draft,id){
 div.querySelector('.conflict')?.remove();const panel=node('div',undefined,'conflict');const server=draft.conflict;
 panel.append(node('h2','Version conflict'),node('p','Server: '+server.status+' — '+server.note),node('p','Your draft: '+draft.status+' — '+draft.note));
 panel.append(button('Use server version',()=>{drafts.set(id,{status:server.status,note:server.note,version:server.version});load()}),button('Keep my draft and retry',()=>{draft.version=server.version;delete draft.conflict;panel.remove();savePlan(id,draft,div)}));div.append(panel)
}
async function toggleFavorite(id){
 if(!config.member||!online()||pending.has(id))return;
 const epoch=config.generation,old=favorites.has(id),desired=!old;pending.add(id);desired?favorites.add(id):favorites.delete(id);updateButtons();
 try{await request('/me/favorites/'+id,{method:'PUT',body:{desiredSaved:desired},key:crypto.randomUUID()});if(config.member&&epoch===config.generation)status(desired?'Course saved.':'Course removed.')}
 catch(e){if(config.member&&epoch===config.generation){old?favorites.add(id):favorites.delete(id);status('Save failed. Previous state restored.','error')}}
 finally{pending.delete(id);updateButtons();if(config.member&&config.view==='favorites'&&epoch===config.generation&&!favorites.has(id))load()}
}
async function savePlan(id,draft,div){
 if(!config.member||!online()||pending.has(id))return;
 const epoch=config.generation;pending.add(id);div.querySelectorAll('button,select,textarea').forEach(b=>b.disabled=true);
 try{const result=await request('/me/plan/'+id,{method:'PATCH',body:{status:draft.status,note:draft.note,expectedVersion:draft.version},key:crypto.randomUUID()});if(epoch===config.generation){drafts.set(id,{status:result.item.status,note:result.item.note,version:result.item.version});status('Plan updated.');pending.delete(id);await load({preserveNotice:true})}}
 catch(e){if(epoch===config.generation){if(e.status===409&&e.data.current){draft.conflict=e.data.current;showConflict(div,draft,id);status('A concurrent edit was detected. Your draft is preserved.','error')}else status('Plan not saved. Your draft is preserved.','error')}}
 finally{pending.delete(id);div.querySelectorAll('button,select,textarea').forEach(b=>b.disabled=!online())}
}
function navigateFilter(page){history.pushState({},'',filterURL(page));load()}
async function load({preserveNotice=false}={}){
 config.request?.abort();const abort=new AbortController();config.request=abort;const signal=abort.signal;
 readRoute();const view=config.view,mode=scenario.value,f=filters();const q=new URLSearchParams({q:f.q,category:f.category,level:f.level,page:String(f.page),limit:'9'});const path=view==='catalog'?'/courses?'+q:view==='detail'?'/courses/'+encodeURIComponent(config.detail):view==='plan'?'/me/plan':'/me/favorites';
 const publicRead=view==='catalog'||view==='detail';const race=mode==='M10'?(++config.race%2?'B':'A'):undefined;
 const render=data=>{if(view==='catalog')renderCatalog(data);else if(view==='detail')renderDetail(data);else if(view==='favorites')renderFavorites(data);else renderPlan(data);displayed={view,path}};
 if(!publicRead&&!config.member){busy(false);showMessage('Sign in as the demo member to view your personal data.');status();return}
 if(!online()){
  busy(false);if(publicRead&&cache.has(path)){render(cache.get(path));status('Offline · showing last successful result (stale).','stale')}else{showMessage('Offline. Reconnect to load this page.');status('Offline · writes disabled.','stale')}return
 }
 if(Date.now()<config.rateUntil){busy(false);status('Rate limited. Wait before refreshing.','error');return}
 if(!displayed||displayed.view!==view){content.replaceChildren(...Array.from({length:3},()=>node('div',undefined,'skeleton')));pages.replaceChildren()}
 busy(true);if(!preserveNotice)status(displayed?.view===view?'Refreshing…':'Loading…');
 try{
  let data=await read(path,signal,mode,race);
  if(config.member&&(view==='catalog'||view==='detail'||view==='favorites')){
   const fav=view==='favorites'?data:await read('/me/favorites',signal,'M01');
   if(signal.aborted)return;
   if(pending.size===0){favorites.clear();fav.items.forEach(x=>favorites.add(x.courseId))}
   if(view==='favorites')data=await Promise.all(fav.items.map(x=>read('/courses/'+x.courseId,signal,'M01')))
  }
  if(signal.aborted)return;
  if(publicRead)cache.set(path,data);render(data);if(!preserveNotice)status();
 }catch(e){
  if(signal.aborted)return;
  if(e.status===429){lockRate(e.retry);status('Rate limited. Retry after '+e.retry+' seconds.','error')}
  else if(e.status===401||e.status===403)status('Session expired or access denied.','error');
  else if(e.status===404)status('Course not found.','error');
  else status('Network or server error. Try refreshing.','error');
  if(displayed?.view!==view||displayed?.path!==path)showMessage('Unable to load this page.');
 }finally{if(!signal.aborted)busy(false)}
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>route(b.dataset.view);
$('filters').onsubmit=e=>{e.preventDefault();clearTimeout(config.timer);navigateFilter(1)};
$('search').oninput=()=>{clearTimeout(config.timer);config.request?.abort();config.timer=setTimeout(()=>navigateFilter(1),300)};
for(const id of ['category','level'])$(id).onchange=()=>{clearTimeout(config.timer);navigateFilter(1)};
scenario.onchange=()=>{config.race=0;load()};
$('retry').onclick=()=>load();
$('role').onclick=()=>{config.generation++;config.member=!config.member;config.request?.abort();favorites.clear();drafts.clear();displayed=null;$('role').textContent=config.member?'Sign out':'Sign in as demo';load()};
window.addEventListener('popstate',()=>{clearTimeout(config.timer);load()});
window.addEventListener('online',()=>load());window.addEventListener('offline',()=>load());
load();
