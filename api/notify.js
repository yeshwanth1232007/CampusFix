// Authenticated server-side email notification via Resend.
// Configure RESEND_API_KEY, NOTIFY_TO, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Vercel.
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 const auth=req.headers.authorization||'';
 if(!auth.startsWith('Bearer '))return res.status(401).json({error:'Authentication required'});
 const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return res.status(503).json({error:'Supabase server verification is not configured'});
 const verify=await fetch(url+'/auth/v1/user',{headers:{apikey:key,Authorization:auth}});
 if(!verify.ok)return res.status(401).json({error:'Invalid session'});
 if(!process.env.RESEND_API_KEY||!process.env.NOTIFY_TO)return res.status(503).json({error:'Email integration is not configured'});
 const {title,location,priority,category,description}=req.body||{};
 if(!title||!location)return res.status(400).json({error:'title and location are required'});
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.RESEND_FROM||'CampusFix <onboarding@resend.dev>',to:[process.env.NOTIFY_TO],subject:'New CampusFix issue: '+title,text:'A new campus issue was submitted.\nTitle: '+title+'\nCategory: '+(category||'')+'\nLocation: '+location+'\nPriority: '+(priority||'Medium')+'\nDescription: '+(description||'')})});
 const data=await response.json();return res.status(response.ok?200:502).json(response.ok?{sent:true}:{error:'Email provider rejected the request',details:data});
}
