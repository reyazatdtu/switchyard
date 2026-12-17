import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {start} from '../src/local.mjs';
async function setup(t){
 const dir=await mkdtemp(join(tmpdir(),'switchyard-')),file=join(dir,'test.sqlite');
 let server,base;
 async function open(){server=start({port:0,database:file});await once(server,'listening');base='http://127.0.0.1:'+server.address().port}
 async function shut(){if(server?.listening)await new Promise((r,j)=>server.close(e=>e?j(e):r()))}
 await open();t.after(async()=>{await shut();await rm(dir,{recursive:true,force:true})});
 function client(){
  let cookie;
  async function req(p,data,headers={}){
   const response=await fetch(base+'/api/'+p,{method:data===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(data===undefined?{}:{'Content-Type':'application/json'}),...headers},body:data===undefined?undefined:JSON.stringify(data)});
   const set=response.headers.get('set-cookie');if(set)cookie=set.split(';')[0];
   return {status:response.status,data:await response.json(),set};
  }
  return req;
 }
 return {client,restart:async()=>{await shut();await open()}};
}
const path=id=>'workspaces/'+id;
async function init(api){const x=await api('session');assert.equal(x.status,200);return (await api(path(x.data.workspaces[0].id))).data}
const run=(api,w,action,data={})=>api(path(w.id)+'/command',{action,board:w.boards[0]?.id,revision:w.revision,...data});
test('boards, lists, cards, metadata, moves and persistence through server restart',async t=>{
 const setupResult=await setup(t),api=setupResult.client();let w=await init(api);
 const result=await run(api,w,'board.create',{name:'Ship notes',description:'Deep work',color:'mint'});
 assert.equal(result.status,200);const board=result.data.board;w=result.data.workspace;
 let r=await run(api,w,'list.create',{board,name:'QA',color:'sky'});w=r.data.workspace;
 let b=w.boards.find(x=>x.id===board), [source]=b.columns,qa=b.columns.at(-1);
 r=await run(api,w,'card.create',{board,list:source.id,title:'Write tests',description:'Verify it persists',priority:'High',person:'Reyaz',label:'Engineering',due:'2026-12-22'});
 w=r.data.workspace;b=w.boards.find(x=>x.id===board);const card=b.columns[0].cards[0].id;
 r=await run(api,w,'card.move',{board,card,list:qa.id,index:0});assert.equal(r.status,200);
 await setupResult.restart();
 w=(await api(path(w.id))).data;b=w.boards.find(x=>x.id===board);
 assert.equal(b.columns[0].cards.length,0); assert.equal(b.columns.at(-1).cards[0].title,'Write tests');
 assert.equal(b.columns.at(-1).cards[0].due,'2026-12-22');
 r=await run(api,w,'card.edit',{board,card,list:source.id,title:'Edit tests'});assert.equal(r.status,200);
 w=r.data.workspace;
 r=await run(api,w,'card.delete',{board,card});assert.equal(r.status,200);w=r.data.workspace;
 r=await run(api,w,'list.delete',{board,list:qa.id});assert.equal(r.status,200);w=r.data.workspace;
 r=await run(api,w,'board.delete',{board});assert.equal(r.status,200);
 assert.equal(r.data.workspace.boards.some(x=>x.id===board),false);
});
test('drag indexing correctly reorders within a list',async t=>{
 const {client}=await setup(t),api=client(),w=await init(api);
 const c=w.boards[0].columns[1], ids=c.cards.map(x=>x.id);
 const r=await run(api,w,'card.move',{card:ids[0],list:c.id,index:2});assert.equal(r.status,200);
 assert.deepEqual(r.data.workspace.boards[0].columns[1].cards.map(x=>x.id),[ids[1],ids[2],ids[0]]);
});
test('private by default; member and viewer invitations enforce server permissions',async t=>{
 const {client}=await setup(t), owner=client(), viewer=client(),member=client(),w=await init(owner);
 assert.equal((await viewer(path(w.id))).status,403);
 assert.equal((await viewer(path(w.id)+'/join',{token:'f'.repeat(64)})).status,403);
 const v=await run(owner,w,'invite.create',{role:'viewer'});
 assert.equal(v.status,200);assert.ok(v.data.token);assert.equal(v.data.workspace.invites,undefined);
 const m=await run(owner,v.data.workspace,'invite.create',{role:'member'});
 assert.equal((await viewer(path(w.id)+'/join',{token:v.data.token})).status,200);
 assert.equal((await member(path(w.id)+'/join',{token:m.data.token})).status,200);
 const read=(await viewer(path(w.id))).data,edit=(await member(path(w.id))).data;
 assert.equal(read.role,'viewer');assert.equal(edit.role,'member');
 assert.equal((await run(viewer,read,'board.create',{name:'Forbidden'})).status,403);
 assert.equal((await run(member,edit,'invite.create',{role:'viewer'})).status,403);
 assert.equal((await run(member,edit,'board.delete')).status,403);
 assert.equal((await run(member,edit,'board.edit',{name:'Allowed'})).status,200);
 assert.equal((await viewer(path(w.id))).data.boards[0].name,'Allowed');
});
test('stale writes, bad dates, forged destinations and cross-site requests are rejected',async t=>{
 const {client}=await setup(t),api=client(),w=await init(api);
 const board=w.boards[0],col=board.columns[0];
 assert.equal((await run(api,w,'card.create',{list:col.id,title:'Invalid',due:'2027-02-31'})).status,400);
 assert.equal((await run(api,w,'card.move',{card:col.cards[0].id,list:'nonexistent',index:0})).status,404);
 assert.equal((await api(path(w.id)+'/command',{action:'board.delete',board:board.id,revision:w.revision},{Origin:'https://example.test'})).status,403);
 const writes=await Promise.all([run(api,w,'board.edit',{name:'A'}),run(api,w,'board.edit',{name:'B'})]);assert.deepEqual(writes.map(x=>x.status).sort(),[200,409]);
});
test('role sandbox creates a fresh isolated workspace',async t=>{
 const {client}=await setup(t),api=client(),w=await init(api);
 const trial=await api('sandbox',{role:'viewer'});assert.equal(trial.status,201);
 const trialData=(await api(path(trial.data.id))).data;assert.equal(trialData.role,'viewer');
 assert.notEqual(trialData.boards[0].id,w.boards[0].id);
 assert.equal((await api(path(w.id))).data.role,'owner');
});
