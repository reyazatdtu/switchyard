import {adapter,makeAPI} from './core.mjs';
export default {fetch(req,env){
 if(new URL(req.url).pathname.startsWith('/api/')){
  return makeAPI(adapter((sql,...p)=>env.DB.prepare(sql).bind(...p),r=>r.meta.changes))(req);
 }
 return env.ASSETS.fetch(req);
}};
