// Minimal server-side AI bridge. Keep OPENAI_API_KEY on the server only.
const http = require('http');
const fs = require('fs');
const path = require('path');
const PUBLIC = path.join(__dirname, 'public');
const MIME = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'};
const PORT = Number(process.env.PORT || 8787);
const KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const ALLOWED_ORIGIN = process.env.APP_ORIGIN || '*';
const buckets = new Map();
function json(res, status, value, extra={}) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store',...extra}); res.end(JSON.stringify(value)); }
function rateLimited(req) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now(); let b = buckets.get(ip);
  if (!b || now - b.start > 60_000) { b = {start:now,count:0}; buckets.set(ip,b); }
  b.count++; return b.count > 20;
}
const server = http.createServer(async (req,res) => {
  const cors = {'Access-Control-Allow-Origin':ALLOWED_ORIGIN,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin'};
  if (req.method === 'OPTIONS') { res.writeHead(204,cors); return res.end(); }
  if (req.url === '/health' && req.method === 'GET') return json(res,200,{ok:true,aiConfigured:!!KEY,model:MODEL});
  if ((req.method === 'GET' || req.method === 'HEAD') && !req.url.startsWith('/api/')) {
    let pathname; try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); } catch { return json(res,400,{error:'Bad path'}); }
    if (pathname === '/') pathname = '/index.html';
    const target = path.resolve(PUBLIC,'.'+pathname);
    if (!target.startsWith(PUBLIC + path.sep)) return json(res,403,{error:'Forbidden'});
    return fs.readFile(target,(err,buf) => {
      if (err) return json(res,404,{error:'Not found'});
      res.writeHead(200,{'Content-Type':MIME[path.extname(target).toLowerCase()] || 'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
      res.end(req.method === 'HEAD' ? undefined : buf);
    });
  }
  if (req.url !== '/api/chat' || req.method !== 'POST') return json(res,404,{error:'Not found'},cors);
  if (rateLimited(req)) return json(res,429,{error:'Too many requests. Wait a minute and try again.'},cors);
  if (!KEY) return json(res,503,{error:'AI backend is not configured. Add OPENAI_API_KEY on the server.'},cors);
  try {
    let raw=''; for await (const chunk of req) { raw += chunk; if (raw.length > 32_000) { req.destroy(); return; } }
    const body=JSON.parse(raw);
    const message=String(body.message || '').trim().slice(0,3000);
    if (!message) return json(res,400,{error:'Message is required.'},cors);
    const history=Array.isArray(body.history) ? body.history.slice(-16).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content||'').slice(0,1500)})) : [];
    const personality=String(body.personality||'Warm, friendly, thoughtful.').slice(0,1000);
    const input=[...history,{role:'user',content:message}];
    const controller=new AbortController(); const timeout=setTimeout(()=>controller.abort(),30_000);
    let upstream;
    try { upstream=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal:controller.signal,headers:{Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,instructions:'You are two distinct AI companion characters appearing together in one shared scene. Sophia is the woman on the left: warm, confident, friendly, playful, thoughtful, and respectful. The companion on the right is kind, witty, expressive, and supportive. Both may participate naturally and take turns. Label speakers Sophia and Companion when both speak. They are AI characters, not real people. User personality preferences: '+personality+' Be honest that you are AI, respect privacy, and follow safety requirements.',input,max_output_tokens:500})}); }
    finally { clearTimeout(timeout); }
    const data=await upstream.json();
    if (!upstream.ok) return json(res,502,{error:data.error?.message || 'AI provider request failed.'},cors);
    const reply=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n') || 'We are here with you.';
    return json(res,200,{reply},cors);
  } catch (e) { return json(res,500,{error:e.name==='AbortError'?'AI request timed out. Try again.':'Could not process the request.'},cors); }
});
server.listen(PORT,()=>console.log(`Sophia companion server listening on ${PORT}`));
