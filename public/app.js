const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const titlecase=s=>s[0].toUpperCase()+s.slice(1);
const icons={
 grid:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18M15 3v18"/>', 
 layers:'<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>', 
 plus:'<path d="M12 5v14M5 12h14"/>', more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6m5 9v-2a5 5 0 0 0-4-5"/>',
 check:'<path d="m5 12 4 4L19 6"/>', clock:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>', list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', arrow:'<path d="m9 6 6 6-6 6"/>',
 sparkle:'<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
 move:'<path d="M3 12h18M12 3v18m-3-3 3 3 3-3m-6-12 3-3 3 3M6 9l-3 3 3 3m12-6 3 3-3 3"/>'
};
const ic=name=>!icons[name]?'':'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+(icons[name]||'')+'</svg>';
const colors=['violet','sky','mint','rose','ochre'], labels=['','Design','Engineering','Content','Research','Planning'], tags={Design:'violet',Engineering:'sky',Content:'rose',Research:'mint',Planning:'ochre'};
const pretty={violet:'Lavender',sky:'Blue',mint:'Sage',rose:'Rose',ochre:'Amber'};
const state={workspaces:[],ws:null,boardId:null,tab:'board',query:'',priority:'',busy:false,drag:null};
const board=()=>state.ws?.boards.find(x=>x.id===state.boardId);
const editor=()=>state.ws?.role!=='viewer';
const own=()=>state.ws?.role==='owner';
const selected=(key,collection)=>collection.map(o=>{
 const [v,t]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(v)+'" '+(key===v?'selected':'')+'>'+esc(t)+'</option>';
}).join('');
const idAttrs=(kind,id)=>'data-'+kind+'="'+esc(id)+'"';
const btn=(action,label,icon='',cls='',extra='')=>'<button type="button" class="btn '+cls+'" data-act="'+action+'" '+extra+'>'+ic(icon)+(label?esc(label):'')+'</button>';
const ib=(action,label,icon,extra='')=>btn(action,'',icon,'ghost icon-only','aria-label="'+esc(label)+'" title="'+esc(label)+'" '+extra);
const initials=s=>s.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join('');
const shortDate=s=>new Date(s+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
const dateTime=s=>new Date(s).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
function remember(k,v){try{localStorage.setItem(k,v)}catch{}}
function recall(k){try{return localStorage.getItem(k)}catch{return null}}
async function api(path,data){
 const res=await fetch('/api/'+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const x=await res.json();if(!res.ok)throw Object.assign(new Error(x.error||'Request failed.'),{status:res.status});return x;
}
let toastTimer;
function toast(s){const box=$('#toast');box.textContent=s;box.className='toast';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{box.textContent='';box.className=''},4200)}
function selectBoard(id){state.boardId=id;state.tab='board';state.query='';state.priority='';remember('board-'+state.ws.id,id);render()}
async function load(id){
 state.ws=await api('workspaces/'+id);
 const last=recall('board-'+id);
 state.boardId=state.ws.boards.some(x=>x.id===last)?last:state.ws.boards[0]?.id;
 state.tab='board';state.query='';state.priority='';remember('workspace',id);render();
}
async function session(wanted){
 state.workspaces=(await api('session')).workspaces;
 const id=[wanted,recall('workspace'),state.workspaces[0]?.id].find(x=>state.workspaces.some(y=>y.id===x));
 if(id)await load(id);
}
async function command(action,data={},message='Saved.'){
 if(state.busy)throw new Error('A change is still saving.');
 state.busy=true;
 try{
  const result=await api('workspaces/'+state.ws.id+'/command',{board:state.boardId,revision:state.ws.revision,action,...data});
  state.ws=result.workspace;
  if(result.board){state.boardId=result.board;state.tab='board';state.query='';state.priority=''}
  if(!board())state.boardId=state.ws.boards[0]?.id;
  if(state.boardId)remember('board-'+state.ws.id,state.boardId);
  render();if(message)toast(message);return result;
 }catch(e){
  if(e.status===409){state.ws=await api('workspaces/'+state.ws.id);if(!board())state.boardId=state.ws.boards[0]?.id;render()}
  throw e;
 }finally{state.busy=false}
}
function render(){
 const w=state.ws,b=board();
 $('#sidebar').innerHTML='<div class="brand"><img src="/icon.svg" alt=""><div><strong>Switchyard</strong><small>Work in motion</small></div></div>'
  +'<label class="workspace-select"><span class="workspace-icon">'+ic('layers')+'</span><select id="workspace" aria-label="Switch workspace">'+selected(w.id,state.workspaces.map(x=>[x.id,x.name]))+'</select></label>'
  +'<nav class="navset" aria-label="Boards"><div class="nav-label">Boards'+(editor()?ib('new-board','Create board','plus'):'')+'</div>'
  +w.boards.map(x=>'<button type="button" class="nav-btn '+(b?.id===x.id?'active':'')+'" '+(b?.id===x.id?'aria-current="page"':'')+' data-act="board" '+idAttrs('board',x.id)+'><span class="dot '+x.color+'"></span><span>'+esc(x.name)+'</span></button>').join('')
  +(editor()?'<button type="button" class="nav-btn" data-act="new-board">'+ic('plus')+'<span>New board</span></button>':'')+'</nav>'
  +'<div class="nav-tail"><div class="practice"><strong>Try a different role</strong><p>Open a fresh board as an owner, member, or viewer.</p>'+btn('practice','Open role sandbox','people')+'</div><div class="profile"><span class="avatar violet">'+esc(w.role[0].toUpperCase())+'</span><div><strong>'+titlecase(w.role)+' access</strong><small>Private by default</small></div></div></div>';
 $('#topbar').innerHTML='<div class="crumb">'+ib('mobile','Toggle navigation','menu','aria-controls="sidebar" aria-expanded="'+$('#sidebar').classList.contains('open')+'"').replace('ghost icon-only','ghost icon-only mobile-menu')+'<span class="desktop-only">Workspace</span><span class="desktop-only">'+ic('arrow')+'</span><strong>'+esc(b?.name??w.name)+'</strong></div>'
 +'<div class="top-actions"><span class="status saved">'+ic('check')+' Saved to workspace</span>'+ (own()?btn('invite','Invite','people'):'<span class="tag">'+titlecase(w.role)+'</span>')+(editor()&&b?btn('new-card','New card','plus','primary'):'')+'</div>';
 if(!b){$('#stage').innerHTML='<div class="empty-page"><div class="eyebrow">Your workspace</div><h1>No boards yet</h1><p>Boards bring lists and cards together for one project.</p>'+(editor()?btn('new-board','Create a board','plus','primary'):'')+'</div>';return}
 const all=b.columns.flatMap(c=>c.cards), total=all.length;
 const complete=b.columns.filter(c=>/^(done|complete|completed)$/i.test(c.name.trim())).reduce((n,c)=>n+c.cards.length,0);
 const pct=total?Math.round(complete*100/total):0;
 $('#stage').innerHTML='<section class="hero" aria-label="Board overview"><div class="intro"><div class="eyebrow"><span class="dot '+b.color+'"></span>Project board</div><h1>'+esc(b.name)+'</h1><p>'+esc(b.description||'Keep work moving, one card at a time.')+'</p></div><div class="pulse"><div class="pulse-top"><h2>Board progress</h2><span class="tag">'+ic('sparkle')+' Progress</span></div><div><strong>'+pct+'%</strong><progress value="'+pct+'" max="100" aria-label="Cards in completed lists"></progress><p>'+complete+' of '+total+' cards complete</p></div></div></section>'
 +'<div class="toolbar"><div class="tabs" aria-label="Board views">'+[['board','Board','grid'],['list','List','list'],['activity','Activity','clock']].map(([id,l,i])=>'<button type="button" class="tab '+(id===state.tab?'active':'')+'" aria-pressed="'+(id===state.tab)+'" data-act="tab" data-tab="'+id+'">'+ic(i)+' '+l+'</button>').join('')+'</div><div class="tools">'
 +(state.tab==='activity'?'':'<label class="search">'+ic('search')+'<input type="search" id="search" aria-label="Search cards" placeholder="Search cards" value="'+esc(state.query)+'"></label><select id="priority" aria-label="Filter by priority">'+selected(state.priority,[['','All priorities'],'High','Medium','Low'])+'</select>')
 +(editor()?ib('edit-board','Board settings','more'):'')+'</div></div><div id="content"></div>';
 renderContent();
}
const matches=c=>(!state.priority||state.priority===c.priority)&&(!state.query.trim()||[c.title,c.description,c.person,c.label].some(x=>x.toLowerCase().includes(state.query.trim().toLowerCase())));
function cardHTML(c){
 return '<article class="card" role="listitem" draggable="'+(editor()&&!state.query.trim()&&!state.priority)+'" '+idAttrs('card',c.id)+'>'
 +'<div class="card-top">'+(c.label?'<span class="tag '+tags[c.label]+'">'+esc(c.label)+'</span>':'<span></span>')+'<span class="priority '+c.priority+'">'+c.priority+'</span></div>'
 +'<button type="button" class="card-title" data-act="edit-card" '+idAttrs('card',c.id)+'>'+esc(c.title)+'</button>'
 +(c.description?'<p>'+esc(c.description)+'</p>':'')
 +'<div class="card-foot">'+(c.due?ic('calendar')+'<time datetime="'+esc(c.due)+'">'+esc(shortDate(c.due))+'</time>':'<span>No due date</span>')+(c.person?'<span class="avatar '+(tags[c.label]||'violet')+'" title="'+esc(c.person)+'" aria-label="Assigned to '+esc(c.person)+'">'+esc(initials(c.person))+'</span>':'')+'</div></article>';
}
function renderContent(){
 const b=board(),f=!!(state.query.trim()||state.priority),root=$('#content');if(!root||!b)return;
 if(state.tab==='activity'){root.innerHTML='<section class="views"><h2>Workspace activity</h2><ul class="timeline">'+state.ws.history.map(e=>'<li><span class="dot violet"></span><span>'+esc(e.text)+'</span><time datetime="'+esc(e.time)+'">'+esc(dateTime(e.time))+'</time></li>').join('')+'</ul></section>';return}
 const count=b.columns.flatMap(c=>c.cards).filter(matches).length;
 const note=f?'<p class="filter-note">'+count+' matching '+(count===1?'card':'cards')+'. Clear filters to drag cards.</p>':'';
 if(state.tab==='list'){
  root.innerHTML=note+'<section class="views"><table aria-label="Cards"><thead><tr><th scope="col">Card</th><th scope="col">List</th><th scope="col">Priority</th><th scope="col">Owner</th><th scope="col">Due</th></tr></thead><tbody>'+b.columns.flatMap(col=>col.cards.filter(matches).map(c=>'<tr><td><button class="card-title" data-act="edit-card" '+idAttrs('card',c.id)+'>'+esc(c.title)+'</button></td><td>'+esc(col.name)+'</td><td><span class="priority '+c.priority+'">'+c.priority+'</span></td><td>'+esc(c.person||'Unassigned')+'</td><td>'+esc(c.due?shortDate(c.due):'None')+'</td></tr>')).join('')+(count?'':'<tr><td colspan="5">No cards match.</td></tr>')+'</tbody></table></section>';return;
 }
 root.innerHTML=note+'<div class="kanban" aria-label="Kanban board" tabindex="0">'+b.columns.map(c=>{
  const shown=c.cards.filter(matches);return '<section class="column '+c.color+'" aria-label="'+esc(c.name)+'"><div class="column-top"><span class="dot"></span><h2>'+esc(c.name)+'</h2><span class="count">'+shown.length+'</span><div class="column-tools">'+(editor()?ib('new-card','Add card to '+c.name,'plus',idAttrs('list',c.id))+ib('edit-list','Edit '+c.name,'more',idAttrs('list',c.id)):'')+'</div></div>'
  +'<div role="list" aria-label="'+esc(c.name)+' cards" class="cards" '+idAttrs('list',c.id)+'>'+shown.map(cardHTML).join('')+(shown.length?'':'<div class="empty">'+(f?'No matching cards':editor()?'Drop a card here':'No cards yet')+'</div>')+'</div>'
  +(editor()?'<button type="button" class="add-card" data-act="new-card" '+idAttrs('list',c.id)+'>'+ic('plus')+' Add card</button>':'')+'</section>';
 }).join('')+(editor()?btn('new-list','Add list','plus','add-list'):'')+'</div>';
}
function field(l,n,v='',opts={}){
 const config='class="field" name="'+n+'" aria-label="'+esc(l)+'" '+(opts.req?'required ':'')+(opts.max?'maxlength="'+opts.max+'" ':'')+(opts.disabled?'disabled ':'');
 const control=opts.options?'<select '+config+'>'+selected(v,opts.options)+'</select>':opts.area?'<textarea '+config+'>'+esc(v)+'</textarea>':'<input '+config+' value="'+esc(v)+'" type="'+(opts.type||'text')+'">';
 return '<label class="fieldgroup"><span>'+esc(l)+'</span>'+control+'</label>';
}
const colorOpts=colors.map(c=>[c,pretty[c]]);
function modal(heading,content,{onSave=null,save='Save changes',remove=null,cancel='Cancel'}={}){
 const d=$('#dialog'),opener=document.activeElement;
 d.innerHTML='<form><div class="modal-head"><h2 id="dialog-title">'+esc(heading)+'</h2>'+ib('dismiss','Close','close')+'</div>'+content+'<p class="form-error" role="alert"></p><div class="modal-actions">'+(remove?btn('modal-remove','Delete','','danger'):'')+btn('dismiss',onSave?cancel:'Close')+(onSave?'<button type="submit" class="btn primary">'+esc(save)+'</button>':'')+'</div></form>';
 if(!d.open){d.showModal();d.addEventListener('close',()=>{const replacement=opener?.dataset?.card?Array.from(document.querySelectorAll('button[data-card]')).find(x=>x.dataset.card===opener.dataset.card):null;if(opener?.isConnected)opener.focus();else replacement?.focus()},{once:true})}
 const input=d.querySelector('input:not([disabled]),textarea:not([disabled]),select:not([disabled])');if(input)input.focus();
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(!onSave||state.busy)return;
  const submit=d.querySelector('[type=submit]');submit.disabled=true;
  try{const result=await onSave(Object.fromEntries(new FormData(e.currentTarget)));if(result!==false)d.close()}
  catch(ex){const target=d.querySelector('.form-error');if(target)target.textContent=ex.message}
  finally{submit.disabled=false}
 };
 if(remove)d.querySelector('[data-act=modal-remove]').onclick=remove;
}
function confirmDelete(name,exec){modal('Delete '+name+'?','<p class="modal-copy">This removes it from the workspace. This action can’t be undone.</p>',{onSave:exec,save:'Delete permanently'})}
function boardModal(edit){
 const b=edit?board():null;
 modal(edit?'Board settings':'Create a board',field('Board name','name',b?.name,{req:true,max:100})+field('Description','description',b?.description,{area:true,max:180})+field('Accent','color',b?.color||'violet',{options:colorOpts}),{onSave:v=>command(edit?'board.edit':'board.create',v,edit?'Board updated.':'Board created.'),save:edit?'Save board':'Create board',remove:edit&&own()?()=>confirmDelete('this board',()=>command('board.delete',{},'Board deleted.')):null});
}
function listModal(id){
 const col=board().columns.find(c=>c.id===id);
 modal(col?'List settings':'Create a list',field('List name','name',col?.name,{req:true,max:55})+field('Color','color',col?.color||'sky',{options:colorOpts}),{onSave:v=>command(col?'list.edit':'list.create',{...v,list:id},col?'List updated.':'List created.'),save:col?'Save list':'Create list',remove:col?()=>confirmDelete('this list and its cards',()=>command('list.delete',{list:id},'List deleted.')):null});
}
function cardModal(id,list){
 const b=board();if(!b.columns.length){listModal();return}
 const col=b.columns.find(c=>c.cards.some(x=>x.id===id));const c=col?.cards.find(x=>x.id===id);const disabled=!editor();
 const body=field('Title','title',c?.title,{req:true,max:120,disabled})+field('Description','description',c?.description,{area:true,max:1000,disabled})
 +'<div class="grid-two">'+field('List','list',col?.id||list||b.columns[0].id,{options:b.columns.map(x=>[x.id,x.name]),disabled})
 +field('Priority','priority',c?.priority||'Medium',{options:['Low','Medium','High'],disabled})+field('Label','label',c?.label||'',{options:labels.map(l=>[l,l||'No label']),disabled})
 +field('Due date','due',c?.due,{type:'date',disabled})+field('Assignee','person',c?.person,{max:35,disabled})+'</div>'
 +(c&&!disabled?'<p class="modal-copy">To move without dragging, choose another list above and save.</p>':'');
 modal(c?(disabled?'View card':'Edit card'):'Create a card',body,{onSave:disabled?null:v=>command(c?'card.edit':'card.create',{...v,card:id},c?'Card updated.':'Card created.'),save:c?'Save card':'Create card',remove:c&&!disabled?()=>confirmDelete('this card',()=>command('card.delete',{card:id},'Card deleted.')):null});
}
function practice(){
 modal('Explore role-based access','<p class="modal-copy">Each practice workspace gets its own sample data. Owners can invite people and delete boards; members can edit work; viewers can only read.</p>'
 +field('Practice as','role','viewer',{options:[['viewer','Viewer · read only'],['member','Member · edit work'],['owner','Owner · manage everything']]}),
 {onSave:async v=>{const r=await api('sandbox',v);await session(r.id);toast('Opened a '+v.role+' practice workspace.')},save:'Open practice board'});
}
function invite(){
 modal('Invite to workspace','<p class="modal-copy">Anyone with this link can join with the selected role. The link expires in seven days. Send it only to people you trust.</p>'+field('Access','role','viewer',{options:[['viewer','Viewer · read only'],['member','Member · edit work']]}),
 {onSave:async v=>{
  const r=await command('invite.create',v,'Invitation created.');
  const link=new URL(location.origin);link.hash='join='+state.ws.id+'.'+r.token;
  modal('Invitation link','<p class="modal-copy">This link grants '+esc(v.role)+' access to this workspace.</p><label class="fieldgroup">Copy this link<input id="invite-link" class="field" readonly value="'+esc(link.href)+'"></label>'+btn('copy','Copy link'));
  return false;
 },save:'Create invitation'});
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-act]');if(!button)return;
 const a=button.dataset.act;
 try{
  if(a==='dismiss')$('#dialog').close();
  if(a==='mobile')button.setAttribute('aria-expanded',$('#sidebar').classList.toggle('open'));
  if(a==='board'){selectBoard(button.dataset.board);$('#sidebar').classList.remove('open')}
  if(a==='tab'){state.tab=button.dataset.tab;render();document.querySelector('[data-tab="'+state.tab+'"]')?.focus()}
  if(a==='new-board'||a==='edit-board')boardModal(a==='edit-board');
  if(a==='new-list'||a==='edit-list')listModal(button.dataset.list);
  if(a==='new-card'||a==='edit-card')cardModal(button.dataset.card,button.dataset.list);
  if(a==='practice')practice();
  if(a==='invite')invite();
  if(a==='copy'){const input=$('#invite-link');input.select();if(navigator.clipboard){try{await navigator.clipboard.writeText(input.value);toast('Link copied.');return}catch{}}toast('Link selected. Use your copy shortcut.')}
 }catch(ex){toast(ex.message)}
});
document.addEventListener('input',e=>{if(e.target.id==='search'){state.query=e.target.value;renderContent()}});
document.addEventListener('change',async e=>{
 if(e.target.id==='priority'){state.priority=e.target.value;renderContent()}
 if(e.target.id==='workspace')try{await load(e.target.value);$('#sidebar').classList.remove('open')}catch(ex){toast(ex.message)}
});
function clearMarker(){document.querySelectorAll('.before,.after,.is-drop').forEach(el=>el.classList.remove('before','after','is-drop'))}
document.addEventListener('dragstart',e=>{
 const el=e.target.closest('.card[draggable=true]');if(!el||state.busy)return;
 state.drag={id:el.dataset.card};e.dataTransfer.setData('text/plain',el.dataset.card);e.dataTransfer.effectAllowed='move';
 requestAnimationFrame(()=>{if(state.drag)el.classList.add('dragging')});
});
document.addEventListener('dragover',e=>{
 const target=e.target.closest('.cards');if(!target||!state.drag)return;e.preventDefault();e.dataTransfer.dropEffect='move';
 clearMarker();target.classList.add('is-drop');const card=e.target.closest('.card');
 if(card&&card.dataset.card!==state.drag.id){const r=card.getBoundingClientRect();card.classList.add(e.clientY>r.top+r.height/2?'after':'before')}
});
document.addEventListener('dragend',()=>{state.drag=null;clearMarker();document.querySelector('.dragging')?.classList.remove('dragging')});
document.addEventListener('drop',async e=>{
 const target=e.target.closest('.cards');if(!target||!state.drag)return;e.preventDefault();
 const moving=state.drag.id,list=target.dataset.list;const ids=Array.from(target.querySelectorAll('.card')).map(x=>x.dataset.card).filter(x=>x!==moving);
 const dest=e.target.closest('.card');let index=ids.length;
 if(dest?.dataset.card===moving)return;
 if(dest&&ids.includes(dest.dataset.card)){const r=dest.getBoundingClientRect();index=ids.indexOf(dest.dataset.card)+(e.clientY>r.top+r.height/2?1:0)}
 state.drag=null;clearMarker();document.querySelector('.dragging')?.classList.remove('dragging');
 try{await command('card.move',{card:moving,list,index},'Card moved and saved.');Array.from(document.querySelectorAll('button[data-card]')).find(x=>x.dataset.card===moving)?.focus({preventScroll:true})}catch(ex){toast(ex.message)}
});
(async()=>{
 try{
  await session();const hash=location.hash.match(/^#join=([0-9a-f]{32})\.([0-9a-f]{64})$/);
  if(hash){
   history.replaceState(null,'',location.pathname+location.search);
   try{await api('workspaces/'+hash[1]+'/join',{token:hash[2]});await session(hash[1]);toast('You joined the workspace.')}catch(ex){toast(ex.message)}
  }
 }catch(ex){$('#stage').innerHTML='<div class="empty-page"><h1>Workspace didn’t open</h1><p>'+esc(ex.message)+'</p><a href="/">Reload</a></div>'}
})();
