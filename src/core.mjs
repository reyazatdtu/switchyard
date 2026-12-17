const uid=()=>crypto.randomUUID().replaceAll('-','');
const colors=['violet','sky','mint','rose','ochre'];
const roles=['owner','member','viewer'];
const now=()=>new Date().toISOString();
const err=(status,message)=>Object.assign(new Error(message),{status});
const json=(x,status=200,headers={})=>Response.json(x,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const title=(v,max=100)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw err(400,'Enter a name from 1 to '+max+' characters.');return v.trim()};
const detail=(v,max=1000)=>{if(typeof v!=='string'||v.length>max)throw err(400,'Text is too long.');return v.trim()};
const choose=(v,set)=>{if(!set.includes(v))throw err(400,'Choose a valid option.');return v};
const get=(rows,id,label)=>{const r=rows.find(x=>x.id===id);if(!r)throw err(404,label+' not found.');return r};
const event=(data,text)=>{data.history.unshift({id:uid(),text,time:now()});data.history=data.history.slice(0,25)};
const makeColumn=(name,color)=>({id:uid(),name,color,cards:[]});
const makeBoard=(name,description,color)=>({id:uid(),name,description,color,columns:[makeColumn('To do','ochre'),makeColumn('In progress','violet'),makeColumn('Done','mint')]});
const demoDate=(days)=>new Date(Date.now()+days*864e5).toISOString().slice(0,10);
function seed(){
 const a=makeBoard('Studio Launch','Plan, polish, and ship the new Studio experience.','violet');
 a.columns=[makeColumn('Backlog','sky'),...a.columns];
 const add=(i,heading,description,label,priority,person,due)=>a.columns[i].cards.push({id:uid(),title:heading,description,label,priority,person,due});
 add(0,'Explore editorial directions','Collect visual references for the new landing page.','Design','Low','Maya','');
 add(0,'Draft launch announcement','Write the first version for the product update.','Content','Medium','Noah','');
 add(1,'Finalize navigation patterns','Check desktop and mobile states before design handoff.','Design','High','Maya',demoDate(2));
 add(1,'Write onboarding microcopy','Draft first-run empty states and helpful validation.','Content','Medium','Noah',demoDate(5));
 add(1,'Review accessibility checklist','Verify contrast, focus and keyboard movement.','Research','Medium','',demoDate(7));
 add(2,'Build the component library','Document reusable components and variants.','Engineering','High','Isha',demoDate(1));
 add(2,'Run usability sessions','Summarize recurring friction from the prototype.','Research','Medium','Ari',demoDate(3));
 add(3,'Define launch goals','Agree what success looks like before shipping.','Planning','Low','Ari','');
 add(3,'Audit current product flows','List the most important issues to resolve.','Research','Low','Isha','');
 const b=makeBoard('Product Roadmap','Capture and organize bets for the next release.','sky');
 const c=makeBoard('Research Notes','Turn observations into actions the team can track.','mint');
 return {id:uid(),name:'Studio workspace',boards:[a,b,c],history:[{id:uid(),text:'Studio Launch is ready to explore.',time:now()}],invites:{}};
}
function visible(ws,role){const {invites,...data}=ws.data;return {...data,role,revision:ws.revision}}
function locate(board,id){for(const col of board.columns){let index=col.cards.findIndex(c=>c.id===id);if(index>=0)return {col,index,card:col.cards[index]}}throw err(404,'Card not found.')}
async function payload(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))throw err(415,'Expected JSON.');
 const reader=req.body?.getReader(); if(!reader)throw err(400,'Request has no body.');
 const chunks=[];let n=0;
 while(true){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>20000){await reader.cancel();throw err(413,'Request is too large.')}chunks.push(value)}
 const raw=new Uint8Array(n);let pos=0;for(const c of chunks){raw.set(c,pos);pos+=c.byteLength}
 let data;try{data=JSON.parse(new TextDecoder().decode(raw))}catch{throw err(400,'Invalid JSON.')}
 if(!data||Array.isArray(data)||typeof data!=='object')throw err(400,'Expected an object.');return data;
}
const labels=['','Design','Engineering','Content','Research','Planning'];
const priorities=['Low','Medium','High'];
function editCard(b){
 const due=b.due||'';
 if(due&&(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due))throw err(400,'Invalid due date.');
 return {title:title(b.title,120),description:detail(b.description??''),label:choose(b.label??'',labels),priority:choose(b.priority??'Medium',priorities),person:detail(b.person??'',35),due};
}
function apply(data,role,b){
 if(b.action==='invite.create'){
  if(role!=='owner')throw err(403,'Only owners can create invitations.');
  const grant=choose(b.role,['member','viewer']);
  for(const [key,v] of Object.entries(data.invites)){if(v.until<=Date.now())delete data.invites[key]}
  if(Object.keys(data.invites).length>=20)throw err(422,'Too many active invitations.');
  const token=uid()+uid();data.invites[token]={role:grant,until:Date.now()+7*864e5};
  event(data,'Created a '+grant+' invitation.');return {token};
 }
 if(role==='viewer')throw err(403,'Viewers can read, but cannot change a board.');
 if(b.action==='board.create'){
  if(data.boards.length>=12)throw err(422,'This workspace supports up to 12 boards.');
  const board=makeBoard(title(b.name),detail(b.description??'',180),choose(b.color??'violet',colors));
  data.boards.push(board);event(data,'Created board “'+board.name+'”.');return {board:board.id}
 }
 const board=get(data.boards,b.board,'Board');
 if(b.action==='board.edit'){
  board.name=title(b.name);board.description=detail(b.description??'',180);board.color=choose(b.color??board.color,colors);
  event(data,'Updated board “'+board.name+'”.');return {};
 }
 if(b.action==='board.delete'){
  if(role!=='owner')throw err(403,'Only owners can delete boards.');
  data.boards=data.boards.filter(x=>x!==board);event(data,'Deleted board “'+board.name+'”.');return {};
 }
 if(b.action==='list.create'){
  if(board.columns.length>=12)throw err(422,'This board supports up to 12 lists.');
  const col=makeColumn(title(b.name,55),choose(b.color??'sky',colors));board.columns.push(col);
  event(data,'Added list “'+col.name+'”.');return {};
 }
 if(b.action==='list.edit'||b.action==='list.delete'||b.action==='card.create'){
  const col=get(board.columns,b.list,'List');
  if(b.action==='list.edit'){col.name=title(b.name,55);col.color=choose(b.color??col.color,colors);event(data,'Updated list “'+col.name+'”.');return {}}
  if(b.action==='list.delete'){board.columns=board.columns.filter(x=>x!==col);event(data,'Deleted list “'+col.name+'”.');return {}}
  if(board.columns.reduce((n,x)=>n+x.cards.length,0)>=150)throw err(422,'This board supports up to 150 cards.');
  const card={id:uid(),...editCard(b)};col.cards.push(card);event(data,'Added “'+card.title+'” to '+col.name+'.');return {};
 }
 if(!['card.move','card.edit','card.delete'].includes(b.action))throw err(400,'Unknown action.');
 const {col,card,index}=locate(board,b.card);
 if(b.action==='card.delete'){col.cards.splice(index,1);event(data,'Deleted “'+card.title+'”.');return {}}
 if(b.action==='card.edit'){Object.assign(card,editCard(b));if(b.list&&b.list!==col.id){const dest=get(board.columns,b.list,'List');col.cards.splice(index,1);dest.cards.push(card)}event(data,'Updated “'+card.title+'”.');return {}}
 const dest=get(board.columns,b.list,'List');
 if(!Number.isSafeInteger(b.index)||b.index<0||b.index>dest.cards.length)throw err(400,'Invalid card position.');
 col.cards.splice(index,1);dest.cards.splice(Math.min(b.index,dest.cards.length),0,card);
 if(col!==dest||index!==b.index)event(data,'Moved “'+card.title+'” to '+dest.name+'.');return {};
}
export const adapter=(prepare,changes)=>({
 async get(id){const row=await prepare('SELECT revision,data FROM workspaces WHERE id = ?',id).first();return row?{revision:row.revision,data:JSON.parse(row.data)}:null},
 async create(data,person,role){await prepare('INSERT INTO workspaces(id,data) VALUES(?,?)',data.id,JSON.stringify(data)).run();await this.join(data.id,person,role)},
 async list(person){return (await prepare('SELECT workspace,role FROM memberships WHERE person=? ORDER BY rowid',person).all()).results},
 async join(id,person,role){await prepare('INSERT OR IGNORE INTO memberships(person,workspace,role) VALUES(?,?,?)',person,id,role).run()},
 async update(id,rev,data){return changes(await prepare('UPDATE workspaces SET revision=revision+1,data=? WHERE id=? AND revision=?',JSON.stringify(data),id,rev).run())===1}
});
export function makeAPI(db){
 return async (req)=>{
  const u=new URL(req.url);let person=req.headers.get('cookie')?.match(/(?:^|;\s*)sid=([0-9a-f]{32})(?:;|$)/)?.[1];
  const secure=u.protocol==='https:'?'; Secure':'';
  let cookie={};if(!person){person=uid();cookie={'Set-Cookie':'sid='+person+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000'+secure}}
  const send=(data,status)=>json(data,status,cookie);
  try{
   if(req.method==='POST'&&((req.headers.get('origin')&&req.headers.get('origin')!==u.origin)||req.headers.get('sec-fetch-site')==='cross-site'))throw err(403,'Request must come from this app.');
   if(u.pathname==='/api/session'&&req.method==='GET'){
    let memberships=await db.list(person);
    if(!memberships.length){const data=seed();await db.create(data,person,'owner');memberships=await db.list(person)}
    const workspaces=(await Promise.all(memberships.map(async m=>{const ws=await db.get(m.workspace);return ws?{id:m.workspace,name:ws.data.name,role:m.role}:null}))).filter(Boolean);
    return send({workspaces});
   }
   if(u.pathname==='/api/sandbox'&&req.method==='POST'){
    const b=await payload(req), role=choose(b.role,roles), memberships=await db.list(person);
    if(memberships.length>=15)throw err(422,'Workspace limit reached in this browser.');
    const data=seed();data.name=role[0].toUpperCase()+role.slice(1)+' practice';await db.create(data,person,role);
    return send({id:data.id},201);
   }
   const match=u.pathname.match(/^\/api\/workspaces\/([0-9a-f]{32})(?:\/(command|join))?$/);
   if(!match)throw err(404,'Endpoint not found.');
   const [,id,sub]=match;
   const ws=await db.get(id);if(!ws)throw err(404,'Workspace not found.');
   let role=(await db.list(person)).find(m=>m.workspace===id)?.role;
   if(sub==='join'&&req.method==='POST'){
    const b=await payload(req);
    if(role)return send({id});
    const token=typeof b.token==='string'&&/^[0-9a-f]{64}$/.test(b.token)?ws.data.invites[b.token]:null;
    if(!token||token.until<Date.now())throw err(403,'This invitation is invalid or expired.');
    if((await db.list(person)).length>=15)throw err(422,'Workspace limit reached.');
    await db.join(id,person,token.role);return send({id});
   }
   if(!role)throw err(403,'You don’t have access to this workspace.');
   if(!sub&&req.method==='GET')return send(visible(ws,role));
   if(sub==='command'&&req.method==='POST'){
    const b=await payload(req);
    if(b.revision!==ws.revision)throw err(409,'This board changed in another tab. Refresh and try again.');
    const extra=apply(ws.data,role,b);
    if(!await db.update(id,ws.revision,ws.data))throw err(409,'This board changed in another tab. Refresh and try again.');
    ws.revision++;return send({workspace:visible(ws,role),...extra});
   }
   throw err(405,'Method not allowed.');
  }catch(e){if(!e.status)console.error(e);return send({error:e.status?e.message:'Something went wrong on the server.'},e.status||500)}
 };
}
