const cfg=window.CAMPUSFIX_CONFIG||{};
const ready=cfg.supabaseUrl&&!cfg.supabaseUrl.includes("YOUR_PROJECT")&&cfg.supabaseAnonKey&&!cfg.supabaseAnonKey.includes("YOUR_");
const db=ready?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
const $=s=>document.querySelector(s);
const page=location.pathname.split('/').pop()||'index.html';
let signedInUser=null, signedInProfile=null;
function notice(msg){const el=$('#notice');if(el){el.textContent=msg;el.hidden=false;}}
function requireConfig(){if(!db){notice('Supabase is not configured. Check config.js.');return false;}return true;}
async function loadIdentity(){
 if(!requireConfig())return null;
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user)return null;
 const {data:profile}=await db.from('profiles').select('id,username,full_name,role').eq('id',user.id).maybeSingle();
 signedInUser=user;signedInProfile=profile||{id:user.id,role:'student',full_name:user.user_metadata?.full_name||''};
 document.querySelectorAll('[data-admin-link]').forEach(el=>el.hidden=signedInProfile.role!=='admin');
 return {user,profile:signedInProfile};
}
async function guard(){
 const identity=await loadIdentity();
 const protectedPages=['dashboard.html','report.html','issues.html','manage.html'];
 if(protectedPages.includes(page)&&!identity){location.replace('login.html');return null;}
 if(page==='manage.html'&&identity?.profile.role!=='admin'){notice('Administrator access is required to manage campus issues.');setTimeout(()=>location.replace('issues.html'),1400);return null;}
 return identity;
}
document.addEventListener('DOMContentLoaded',async()=>{
 const logout=$('#logout');if(logout)logout.onclick=async()=>{if(db)await db.auth.signOut();location.href='login.html';};
 const register=$('#registerForm');if(register)register.onsubmit=async e=>{
  e.preventDefault();if(!requireConfig())return;
  const username=$('#username').value.trim().toLowerCase(),email=$('#email').value.trim(),password=$('#password').value,full_name=$('#fullName').value.trim();
  if(!/^[a-z0-9_]{3,24}$/.test(username)){notice('Username must be 3–24 characters using letters, numbers or underscores.');return;}
  const {error}=await db.auth.signUp({email,password,options:{data:{username,full_name}}});
  if(error)notice(error.message);else notice('Account created. Check your email to confirm, then log in using your registered email and password.');
 };
 const login=$('#loginForm');if(login)login.onsubmit=async e=>{
  e.preventDefault();if(!requireConfig())return;
  const {error}=await db.auth.signInWithPassword({email:$('#email').value.trim(),password:$('#password').value});
  if(error)notice(error.message);else location.href='dashboard.html';
 };
 const identity=await guard();if(['dashboard.html','report.html','issues.html','manage.html'].includes(page)&&!identity)return;
 if(page==='dashboard.html'||page==='index.html'){
  const who=identity||await loadIdentity();
  if(who){
   let q=db.from('issues').select('*').order('created_at',{ascending:false});if(who.profile.role!=='admin')q=q.eq('user_id',who.user.id);const {data:issues=[],error}=await q;
   if(error){notice(error.message);return;}
   $('#welcome')&&($('#welcome').textContent='Welcome, '+(who.profile.full_name||who.profile.username||who.user.email));
   $('#total')&&($('#total').textContent=issues.length);
   $('#pending')&&($('#pending').textContent=issues.filter(x=>x.status==='Pending').length);
   $('#progress')&&($('#progress').textContent=issues.filter(x=>x.status==='In Progress').length);
   $('#resolved')&&($('#resolved').textContent=issues.filter(x=>x.status==='Resolved').length);
   $('#recent')&&($('#recent').innerHTML=issues.slice(0,5).map(x=>'<article class="card"><b>'+safe(x.title)+'</b><p>'+safe(x.location)+' · '+safe(x.status)+'</p><small>Reported: '+formatDateTime(x.created_at)+'</small></article>').join('')||'No reports yet.');
  }else if(page==='index.html')location.href='login.html';
 }
 const form=$('#issueForm');if(form)form.onsubmit=async e=>{
  e.preventDefault();if(!requireConfig())return;
  const who=identity||await loadIdentity();if(!who){notice('Please log in again.');return;}
  const payload={user_id:who.user.id,title:$('#title').value.trim(),category:$('#category').value,location:$('#location').value.trim(),priority:$('#priority').value,description:$('#description').value.trim()};
  const {data:created,error}=await db.from('issues').insert(payload).select().single();
  if(error){notice(error.message);return;}
  form.reset();notice('Issue submitted and saved successfully.');
  const {data:{session}}=await db.auth.getSession();
  try{
   const mail=await fetch('/api/notify',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({title:payload.title,location:payload.location,priority:payload.priority,category:payload.category,description:payload.description})});
   if(mail.ok)notice('Issue submitted. Email notification sent to the maintenance contact.');
   else if(mail.status!==503)notice('Issue saved, but email notification could not be sent. Check Vercel email settings.');
  }catch(_){notice('Issue saved. Email notification service is not reachable right now.');}
 };
 if(page==='issues.html'||page==='manage.html'){
  const isAdmin=identity.profile.role==='admin';
  let q=db.from('issues').select('*').order('created_at',{ascending:false});
  if(!isAdmin)q=q.eq('user_id',identity.user.id);
  const {data:issues,error}=await q;
  if(error){notice(error.message);return;}
  const target=$('#issueList');
  if(target)target.innerHTML=(issues||[]).map(x=>'<article class="card issue-card" data-status="'+safe(x.status)+'" data-search="'+safe((x.title+' '+x.category+' '+x.location).toLowerCase())+'"><h3>'+safe(x.title)+'</h3><p>'+safe(x.category)+' · '+safe(x.location)+' · '+safe(x.priority)+'</p><p>'+safe(x.description)+'</p><p><b>Status:</b> <span class="status-badge status-'+safe(x.status.toLowerCase().replace(/ /g,'-'))+'">'+safe(x.status)+'</span></p><p><b>Reported on:</b> '+formatDateTime(x.created_at)+'</p><p><b>Last updated:</b> '+formatDateTime(x.updated_at||x.created_at)+'</p>'+(isAdmin?'<label>Update status <select data-id="'+x.id+'" class="statusSelect"><option '+(x.status==='Pending'?'selected':'')+'>Pending</option><option '+(x.status==='In Progress'?'selected':'')+'>In Progress</option><option '+(x.status==='Resolved'?'selected':'')+'>Resolved</option></select></label>':'')+'</article>').join('')||'No issues found.';
  const applyIssueFilters=()=>{const term=($('#issueSearch')?.value||'').trim().toLowerCase(),status=$('#statusFilter')?.value||'all';document.querySelectorAll('.issue-card').forEach(card=>{card.hidden=!(card.dataset.search.includes(term)&&(status==='all'||card.dataset.status===status));});};
  $('#issueSearch')?.addEventListener('input',applyIssueFilters);
  $('#statusFilter')?.addEventListener('change',applyIssueFilters);
  document.querySelectorAll('.statusSelect').forEach(sel=>sel.onchange=async()=>{
   const {error}=await db.from('issues').update({status:sel.value,updated_at:new Date().toISOString()}).eq('id',sel.dataset.id);
   if(error)notice(error.message);else notice('Issue status updated.');
  });
 }
});
function formatDateTime(value){if(!value)return 'Not available';const date=new Date(value);if(Number.isNaN(date.getTime()))return 'Not available';return new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata',timeZoneName:'short'}).format(date);}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
