import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createStateCraft} from '../statecraft/server.mjs';

export async function startReference({port=8782,apiPort=8781}={}){
 const mock=createStateCraft();
 await new Promise((resolve,reject)=>{mock.once('error',reject);mock.listen(apiPort,'127.0.0.1',resolve)});
 const files={'/':['index.html','text/html; charset=utf-8'],'/app.mjs':['app.mjs','text/javascript; charset=utf-8']};
 const ui=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/config.json'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({api:'http://127.0.0.1:'+mock.address().port}));return}
  const file=files[path];if(!file||req.method!=='GET'){res.writeHead(404).end();return}
  try{res.writeHead(200,{'Content-Type':file[1],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(new URL(file[0],import.meta.url)))}catch{res.destroy()}
 });
 try{await new Promise((resolve,reject)=>{ui.once('error',reject);ui.listen(port,'127.0.0.1',resolve)})}catch(e){mock.close();throw e}
 const close=async()=>{for(const server of [ui,mock])server.closeAllConnections();await Promise.all([ui,mock].map(s=>new Promise(r=>s.close(r))))};
 return {url:'http://127.0.0.1:'+ui.address().port,api:'http://127.0.0.1:'+mock.address().port,close};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const ref=await startReference();console.log('StateCraft reference: '+ref.url)}
