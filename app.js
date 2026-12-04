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
   const resolvedCount=issues.filter(x=>x.status==='Resolved').length;
   $('#resolved')&&($('#resolved').textContent=resolvedCount);
   const resolutionRate=issues.length?Math.round(resolvedCount/issues.length*100):0;
   $('#resolutionSummary')&&($('#resolutionSummary').textContent=issues.length+' reports submitted · '+resolvedCount+' resolved');
   $('#resolutionBar')&&($('#resolutionBar').style.width=resolutionRate+'%');
   $('#resolutionRate')&&($('#resolutionRate').textContent=resolutionRate+'% resolved');
   $('#recent')&&($('#recent').innerHTML=issues.slice(0,5).map(x=>'<article class="card"><div class="card-topline"><span class="eyebrow">CAMPUSFIX REPORT · '+safe(String(x.id).slice(-6).toUpperCase())+'</span><span class="status-badge status-'+safe(x.status.toLowerCase().replace(/ /g,'-'))+'">'+safe(x.status)+'</span></div><b>'+safe(x.title)+'</b><p>'+safe(x.location)+' · '+safe(x.category)+'</p><small>Reported: '+formatDateTime(x.created_at)+' · '+timeSince(x.created_at)+'</small></article>').join('')||'No reports yet.');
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
  const openCount=(issues||[]).filter(x=>x.status!=='Resolved').length,resolvedCount=(issues||[]).filter(x=>x.status==='Resolved').length,urgentCount=(issues||[]).filter(x=>x.priority==='High'||x.priority==='Urgent').length;
  $('#adminOpen')&&($('#adminOpen').textContent=openCount);
  $('#adminUrgent')&&($('#adminUrgent').textContent=urgentCount);
  $('#adminResolved')&&($('#adminResolved').textContent=resolvedCount);
  $('#adminRate')&&($('#adminRate').textContent=(issues.length?Math.round(resolvedCount/issues.length*100):0)+'%');
  const target=$('#issueList');
  if(target)target.innerHTML=(issues||[]).map(x=>'<article class="card issue-card" data-status="'+safe(x.status)+'" data-search="'+safe((x.title+' '+x.category+' '+x.location+' '+x.id).toLowerCase())+'"><div class="card-topline"><span class="eyebrow">REPORT · '+safe(String(x.id).slice(-6).toUpperCase())+'</span><span class="priority-badge priority-'+safe(x.priority.toLowerCase())+'">'+safe(x.priority)+' priority</span></div><h3>'+safe(x.title)+'</h3><p>'+safe(x.category)+' · '+safe(x.location)+'</p><p>'+safe(x.description)+'</p><p><b>Status:</b> <span class="status-badge status-'+safe(x.status.toLowerCase().replace(/ /g,'-'))+'">'+safe(x.status)+'</span></p><p><b>Reported on:</b> '+formatDateTime(x.created_at)+' <span class="muted">('+timeSince(x.created_at)+')</span></p><p class="updated-line"><b>Last updated:</b> '+formatDateTime(x.updated_at||x.created_at)+'</p>'+(isAdmin?'<label>Update status <select data-id="'+x.id+'" class="statusSelect"><option '+(x.status==='Pending'?'selected':'')+'>Pending</option><option '+(x.status==='In Progress'?'selected':'')+'>In Progress</option><option '+(x.status==='Resolved'?'selected':'')+'>Resolved</option></select></label>':'')+'</article>').join('')||'No issues found.';
  const applyIssueFilters=()=>{const term=($('#issueSearch')?.value||'').trim().toLowerCase(),status=$('#statusFilter')?.value||'all';document.querySelectorAll('.issue-card').forEach(card=>{card.hidden=!(card.dataset.search.includes(term)&&(status==='all'||card.dataset.status===status));});};
  $('#issueSearch')?.addEventListener('input',applyIssueFilters);
  $('#statusFilter')?.addEventListener('change',applyIssueFilters);
  document.querySelectorAll('.statusSelect').forEach(sel=>sel.onchange=async()=>{
   const nextStatus=sel.value,stamp=new Date().toISOString();sel.disabled=true;
   const {error}=await db.from('issues').update({status:nextStatus,updated_at:stamp}).eq('id',sel.dataset.id);
   sel.disabled=false;
   if(error){notice(error.message);return;}
   const card=sel.closest('.issue-card'),badge=card?.querySelector('.status-badge');
   if(card){card.dataset.status=nextStatus;if(badge){badge.textContent=nextStatus;badge.className='status-badge status-'+nextStatus.toLowerCase().replace(/ /g,'-');}const updated=card.querySelector('.updated-line');if(updated)updated.innerHTML='<b>Last updated:</b> '+formatDateTime(stamp);}
   notice('Status updated successfully.');
   const term=($('#issueSearch')?.value||'').trim().toLowerCase(),status=$('#statusFilter')?.value||'all';
   document.querySelectorAll('.issue-card').forEach(c=>c.hidden=!(c.dataset.search.includes(term)&&(status==='all'||c.dataset.status===status)));
   if($('#adminOpen'))$('#adminOpen').textContent=document.querySelectorAll('.issue-card[data-status]:not([data-status="Resolved"])').length;
   if($('#adminResolved'))$('#adminResolved').textContent=document.querySelectorAll('.issue-card[data-status="Resolved"]').length;
  });
 }
});
function timeSince(value){if(!value)return '';const ms=Date.now()-new Date(value).getTime();if(!Number.isFinite(ms)||ms<0)return '';const days=Math.floor(ms/86400000),hours=Math.floor(ms%86400000/3600000);if(days>0)return days+'d '+hours+'h ago';const mins=Math.floor(ms/60000);if(mins>=60)return Math.floor(mins/60)+'h '+(mins%60)+'m ago';return Math.max(1,mins)+'m ago';}
function formatDateTime(value){if(!value)return 'Not available';const date=new Date(value);if(Number.isNaN(date.getTime()))return 'Not available';return new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata',timeZoneName:'short'}).format(date);}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
