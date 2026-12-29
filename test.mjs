import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStateCraft} from './statecraft/server.mjs';
const auth={'Authorization':'Bearer demo-member'};
async function withServer(factory,fn){const server=factory();await new Promise(r=>server.listen(0,'127.0.0.1',r));let base='http://127.0.0.1:'+server.address().port;const req=async(path,{method='GET',headers={},body}={})=>{let r=await fetch(base+path,{method,headers:{...headers,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,headers:r.headers,data:r.status===204?null:await r.json()}};try{await fn(req)}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}}
test('StateCraft pagination, filters, errors, transient and simulated network failure',()=>withServer(createStateCraft,async req=>{
 let r=await req('/courses?limit=5');assert.equal(r.data.total,48);assert.equal(r.data.items.length,5);
 r=await req('/courses?category=ui&level=beginner');assert.equal(r.data.total,8);
 assert.equal((await req('/courses?page=0')).status,400);
 assert.equal((await req('/courses',{headers:{'X-Mock-Scenario':'M03'}})).data.total,0);
 assert.equal((await req('/courses',{headers:{'X-Mock-Scenario':'M05'}})).status,503);
 assert.equal((await req('/courses',{headers:{'X-Mock-Scenario':'M05'}})).status,200);
 r=await req('/courses',{headers:{'X-Mock-Scenario':'M06'}});assert.equal(r.status,429);assert.equal(r.headers.get('Retry-After'),'5');
 assert.equal((await req('/courses/C01',{headers:{'X-Mock-Scenario':'M08'}})).status,404);
 await assert.rejects(req('/courses',{headers:{'X-Mock-Scenario':'M04'}}));
 assert.equal((await req('/me/favorites')).status,401);assert.equal((await req('/me/favorites',{headers:{Authorization:'Bearer other'}})).status,403);
}));
test('StateCraft out-of-order responses',()=>withServer(createStateCraft,async req=>{
 const order=[];await Promise.all([req('/courses?q=layout',{headers:{'X-Mock-Scenario':'M10','X-Mock-Race':'A'}}).then(()=>order.push('A')),req('/courses?q=keyboard',{headers:{'X-Mock-Scenario':'M10','X-Mock-Race':'B'}}).then(()=>order.push('B'))]);assert.deepEqual(order,['B','A'])
}));
test('StateCraft favorites: idempotency and failed writes',()=>withServer(createStateCraft,async req=>{
 const path='/me/favorites/C02',headers={...auth,'Idempotency-Key':'save1'},body={desiredSaved:true};
 let r=await req(path,{method:'PUT',headers,body});assert.deepEqual(r.data,{courseId:'C02',saved:true});
 assert.deepEqual((await req(path,{method:'PUT',headers,body})).data,r.data);
 assert.equal((await req(path,{method:'PUT',headers,body:{desiredSaved:false}})).status,409);
 assert.equal((await req(path,{method:'PUT',headers:{...auth,'Idempotency-Key':'fail','X-Mock-Scenario':'M11'},body:{desiredSaved:false}})).status,503);
 assert.equal((await req('/me/favorites',{headers:auth})).data.items.filter(x=>x.courseId==='C02').length,1);
}));
test('StateCraft plan version checks and replay',()=>withServer(createStateCraft,async req=>{
 let path='/me/plan/P01',headers={...auth,'Idempotency-Key':'plan1'},body={status:'done',note:'Revised',expectedVersion:1};
 let r=await req(path,{method:'PATCH',headers,body});assert.equal(r.status,200);assert.equal(r.data.item.version,2);
 assert.deepEqual((await req(path,{method:'PATCH',headers,body})).data,r.data);
 r=await req(path,{method:'PATCH',headers:{...auth,'Idempotency-Key':'stale'},body});assert.equal(r.status,409);assert.equal(r.data.current.version,2);
 r=await req(path,{method:'PATCH',headers:{...auth,'Idempotency-Key':'conflict','X-Mock-Scenario':'M09'},body:{...body,expectedVersion:2}});assert.equal(r.status,409);assert.equal(r.data.version,3)
}));
