// Optional Resend email notification endpoint. Configure RESEND_API_KEY and NOTIFY_TO in Vercel.
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 if(!process.env.RESEND_API_KEY||!process.env.NOTIFY_TO)return res.status(503).json({error:'Email integration is not configured'});
 const {title,location,priority}=req.body||{};
 if(!title||!location)return res.status(400).json({error:'title and location are required'});
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'CampusFix <onboarding@resend.dev>',to:[process.env.NOTIFY_TO],subject:'New CampusFix issue: '+title,text:'A new campus issue was submitted.\nTitle: '+title+'\nLocation: '+location+'\nPriority: '+(priority||'Medium')})});
 const data=await r.json();return res.status(r.ok?200:502).json(data);
}
