import http from 'node:http';
export class HttpError extends Error {
 constructor(status,code,message,extra={}){super(message);Object.assign(this,{status,code,extra})}
}
export const fail=(status,code,message,extra)=>{throw new HttpError(status,code,message,extra)};
export const clone=x=>structuredClone(x);
export const delay=ms=>new Promise(r=>setTimeout(r,ms));
export function auth(req){const token=req.headers.authorization;if(!token)fail(401,'AUTH_REQUIRED','Use the public local demo-member token.');if(token!=='Bearer demo-member')fail(403,'FORBIDDEN','This fixture accepts only demo-member.');}
export function pagination(url,rows){let page=Number(url.searchParams.get('page')??1),limit=Number(url.searchParams.get('limit')??12);if(!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(limit)||limit<1||limit>50)fail(400,'INVALID_PAGE','page >= 1; limit 1–50');return {items:rows.slice((page-1)*limit,page*limit),page,limit,total:rows.length}}
export async function body(req){let raw='';for await(const c of req){raw+=c;if(raw.length>32768)fail(413,'BODY_TOO_LARGE','Body exceeds mock limit.')}try{const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error();return parsed}catch{fail(400,'INVALID_JSON','Expected JSON object.')}}
export function key(req){let k=req.headers['idempotency-key'];if(typeof k!=='string'||!k.trim()||k.length>128)fail(400,'INVALID_KEY','Provide Idempotency-Key (1–128 characters).');return k}
export function replay(cache,scope,k,payload,compute){const id=scope+'|'+k;const hash=JSON.stringify(payload,Object.keys(payload).sort());if(cache.has(id)){const prev=cache.get(id);if(prev.hash!==hash)fail(409,'IDEMPOTENCY_CONFLICT','Same key, different request.');return clone(prev.value)}const value=compute();cache.set(id,{hash,value:clone(value)});return value}
export function createServer(handler){return http.createServer(async(req,res)=>{
 const origin=req.headers.origin;if(origin&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization,Idempotency-Key,X-Mock-Scenario,X-Mock-Race');res.setHeader('Access-Control-Expose-Headers','Retry-After')}
 if(req.method==='OPTIONS'){res.writeHead(204).end();return}
 const url=new URL(req.url,'http://127.0.0.1');
 const send=(status,value,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(status===204?'':JSON.stringify(value))};
 try{let result=await handler(req,url);if(result===null){res.destroy();return}send(result.status??200,result.data,result.headers)}catch(e){if(e instanceof HttpError)send(e.status,{code:e.code,message:e.message,...e.extra},e.status===429?{'Retry-After':'5'}:{});else{console.error('Mock internal error:',e.message);send(500,{code:'INTERNAL_ERROR',message:'Mock server error.'})}}
})}
export const ok=(data,status=200)=>({data,status});
