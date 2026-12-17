import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,createReadStream,mkdirSync} from 'node:fs';
import {Readable} from 'node:stream';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {adapter,makeAPI} from './core.mjs';
const types={'/':'text/html; charset=utf-8','/app.js':'text/javascript; charset=utf-8','/style.css':'text/css; charset=utf-8','/icon.svg':'image/svg+xml'};
export function start({port=Number(process.env.PORT||4173),host=process.env.HOST||'127.0.0.1',database=process.env.DB_FILE||'.data/switchyard.sqlite'}={}){
 if(database!==':memory:')mkdirSync(dirname(database),{recursive:true});
 const sqlite=new DatabaseSync(database);
 sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
 sqlite.exec(readFileSync(new URL('../migrations/0001_init.sql',import.meta.url),'utf8'));
 const db=adapter((sql,...p)=>({first:()=>sqlite.prepare(sql).get(...p),all:()=>({results:sqlite.prepare(sql).all(...p)}),run:()=>sqlite.prepare(sql).run(...p)}),r=>Number(r.changes));
 const api=makeAPI(db);
 const server=createServer(async (req,res)=>{
  try{
   const url=new URL(req.url,'http://'+req.headers.host);
   if(url.pathname.startsWith('/api/')){
    const body=['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'};
    const response=await api(new Request(url,{method:req.method,headers:req.headers,...body}));
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
   }
   if(!Object.hasOwn(types,url.pathname)||!['GET','HEAD'].includes(req.method)){res.writeHead(404).end('Not found');return}
   const file=new URL('../public/'+(url.pathname==='/'?'index.html':url.pathname.slice(1)),import.meta.url);
   res.writeHead(200,{'Content-Type':types[url.pathname],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"});
   if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch(e){console.error(e);if(!res.headersSent)res.writeHead(500);res.end('Unexpected error')}
 });
 server.on('close',()=>sqlite.close());return server.listen(port,host);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const server=start();
 server.on('listening',()=>console.log('Switchyard is ready: http://'+server.address().address+':'+server.address().port));
 server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Port '+(process.env.PORT||4173)+' is already in use. Close the other Switchyard window and try again.':error);process.exitCode=1});
}
