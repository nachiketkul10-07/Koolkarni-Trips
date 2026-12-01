'use strict';
const express = require('express');
const mysql = require('mysql2/promise');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {hashPassword,verifyPassword,hasRole}=require('./lib/security');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by'); app.use(express.json({limit:'32kb'}));
app.use((req,res,next)=>{if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('origin')){try{const originHost=new URL(req.get('origin')).host;const expectedHost=(req.get('x-forwarded-host')||'').split(',')[0].trim()||req.get('host');if(originHost!==expectedHost)return res.status(403).json({error:'Cross-site request rejected'})}catch{return res.status(403).json({error:'Invalid request origin'})}}next()});
const requestCounts=new Map(); app.use((req,res,next)=>{if(!req.path.startsWith('/api/v1/auth/')&&!req.path.startsWith('/api/v1/chat'))return next();const now=Date.now(),entry=requestCounts.get(req.ip)||{minute:Math.floor(now/60000),count:0};if(entry.minute!==Math.floor(now/60000)){entry.minute=Math.floor(now/60000);entry.count=0}if(entry.count>=30)return res.status(429).json({error:'Too many requests. Please try again shortly.'});entry.count++;requestCounts.set(req.ip,entry);next()});
const usePostgres = !process.env.DB_HOST && Boolean(process.env.DATABASE_URL);
const dbAdapter = usePostgres ? require('./db-adapter') : null;
const pool = usePostgres
  ? dbAdapter.createPostgresPool()
  : mysql.createPool({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'koolkarni_trips',waitForConnections:true,connectionLimit:10,decimalNumbers:true});
if (usePostgres && dbAdapter) { dbAdapter.ensurePostgresInitialized(pool).catch(e => console.error('PG init error:', e.message)); }
const configuredSecret=process.env.SESSION_SECRET; if(process.env.NODE_ENV==='production'&&(!configuredSecret||configuredSecret.length<32)) throw new Error('SESSION_SECRET must be at least 32 characters in production'); const secret=configuredSecret||'development-only-change-me';
function tokenFor(user){const p=Buffer.from(JSON.stringify({id:user.id,role:user.role,exp:Date.now()+7*864e5})).toString('base64url');return p+'.'+crypto.createHmac('sha256',secret).update(p).digest('base64url')}
async function auth(req,res,next){try{const raw=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('kt_session='))?.slice(11);if(!raw)return res.status(401).json({error:'Sign in required'});const [payload,sigText]=raw.split('.');const expected=crypto.createHmac('sha256',secret).update(payload).digest();const supplied=Buffer.from(sigText||'','base64url');if(supplied.length!==expected.length||!crypto.timingSafeEqual(expected,supplied))throw Error();const d=JSON.parse(Buffer.from(payload,'base64url'));if(d.exp<Date.now())throw Error();const [[account]]=await pool.execute('SELECT r.name role FROM users u JOIN roles r ON r.id=u.role_id JOIN auth_sessions s ON s.user_id=u.id WHERE u.id=? AND s.token_hash=? AND s.expires_at>NOW()',[d.id,crypto.createHash('sha256').update(raw).digest('hex')]);if(!account)throw Error();req.user={...d,role:account.role};next()}catch{return res.status(401).json({error:'Session expired. Please sign in again.'})}}
const roles=(...rs)=>(req,res,next)=>hasRole(req.user.role,rs)?next():res.status(403).json({error:'Not authorized'});
app.get('/api/v1/health',async(_q,res)=>{try{await pool.query('SELECT 1');const [[migration]]=await pool.query('SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1');const [tables]=await pool.query("SELECT TABLE_NAME tableName,TABLE_ROWS rowsEstimate FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('real_places','real_airports','demo_routes','source_registry')");const catalog=Object.fromEntries(tables.map(row=>[row.tableName,Number(row.rowsEstimate)||0]));res.json({status:'ok',database:'connected',schemaVersion:migration?.version||null,catalog,countsAreEstimates:true,serverTime:new Date().toISOString()})}catch(error){res.status(503).json({status:'degraded',database:'unavailable',error:['ECONNREFUSED','ETIMEDOUT','EHOSTUNREACH','ENOTFOUND'].includes(error.code)?'Database server is unreachable':'Database schema or permissions are not initialized'})}});
app.post('/api/v1/auth/signup',async(req,res)=>{const {fullName,username,email,password,accountType,businessName,registrationNumber}=req.body||{};const isOperator=accountType==='operator';const bizName=String(businessName||'').trim()||`${String(fullName||'').trim()} Travels`;if(typeof fullName!=='string'||fullName.trim().length<2||fullName.length>120||typeof username!=='string'||!/^[A-Za-z0-9_.-]{3,40}$/.test(username)||typeof email!=='string'||email.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof password!=='string'||password.length<10||password.length>128)return res.status(400).json({error:'Enter a valid name, username, email and 10–128 character password'});if(isOperator&&(bizName.length<2||bizName.length>160))return res.status(400).json({error:'Enter a valid business name (2–160 characters) for operator signup'});const c=await pool.getConnection();try{await c.beginTransaction();const passwordHash=await hashPassword(password);const [r]=await c.execute('INSERT INTO users(full_name,username,email,password_hash) VALUES(?,?,?,?)',[fullName.trim(),username,email.toLowerCase(),passwordHash]);if(isOperator){await c.execute("INSERT INTO operator_profiles(user_id,business_name,approval_status) VALUES(?,?,'pending') ON DUPLICATE KEY UPDATE business_name=VALUES(business_name),approval_status='pending'",[r.insertId,bizName]);await c.execute("INSERT INTO operator_applications(user_id,business_name,registration_number,status) VALUES(?,?,?,'pending')",[r.insertId,bizName,String(registrationNumber||'').trim().slice(0,80)||null]);}await c.commit();res.status(201).json({id:r.insertId,role:'traveler',operatorApplicationStatus:isOperator?'pending':null})}catch(e){await c.rollback();res.status(e.code==='ER_DUP_ENTRY'?409:500).json({error:e.code==='ER_DUP_ENTRY'?'Username or email is already registered':'Could not create account'})}finally{c.release()}});
app.post('/api/v1/auth/login',async(req,res)=>{const {username,password}=req.body||{};if(typeof username!=='string'||username.length>254||typeof password!=='string'||password.length>128)return res.status(400).json({error:'Enter username/email and password'});try{const [[u]]=await pool.execute('SELECT u.id,u.password_hash,r.name role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.username=? OR u.email=? LIMIT 1',[username||'',username||'']);const ok=u?await verifyPassword(password||'',u.password_hash):false;await pool.execute('INSERT INTO login_events(user_id,identifier_hash,succeeded) VALUES(?,?,?)',[u?.id||null,crypto.createHash('sha256').update(String(username||'')).digest('hex'),ok]);if(!ok)return res.status(401).json({error:'Invalid username or password'});await pool.execute('DELETE FROM auth_sessions WHERE expires_at<NOW()');const session=tokenFor({id:u.id,role:u.role});await pool.execute('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 7 DAY))',[crypto.createHash('sha256').update(session).digest('hex'),u.id]);const secure=process.env.NODE_ENV==='production'?'; Secure':'';res.setHeader('Set-Cookie','kt_session='+session+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800'+secure);res.json({user:{id:u.id,role:u.role}})}catch{res.status(500).json({error:'Sign in unavailable'})}});
app.post('/api/v1/auth/logout',async(req,res)=>{try{const raw=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('kt_session='))?.slice(11);if(raw)await pool.execute('DELETE FROM auth_sessions WHERE token_hash=?',[crypto.createHash('sha256').update(raw).digest('hex')])}catch{}res.setHeader('Set-Cookie','kt_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');res.json({ok:true})});
app.get('/api/v1/me',auth,async(req,res)=>{const [[u]]=await pool.execute('SELECT id,full_name,username,email,phone,(SELECT name FROM roles WHERE id=role_id) role FROM users WHERE id=?',[req.user.id]);const [[opProfile]]=await pool.execute('SELECT business_name,approval_status,can_submit_trips,can_submit_hotels,can_view_bookings FROM operator_profiles WHERE user_id=?',[req.user.id]);const [[opApp]]=await pool.execute('SELECT id,business_name,registration_number,status,created_at,reviewed_at FROM operator_applications WHERE user_id=? ORDER BY created_at DESC LIMIT 1',[req.user.id]);res.json({user:{...u,operatorProfile:opProfile||null,operatorApplication:opApp||null}})});
app.use((req,res,next)=>{if(/^\/(backend|database|docs|node_modules)(\/|$)/i.test(req.path)||/^\/(package(-lock)?\.json|README\.md|\.env)/i.test(req.path))return res.sendStatus(404);next()});
const realData=require('./routes-realdata')(app,{pool,auth,roles});
require('./local-payment-routes')(app,{pool,auth});
require('./local-catalog-admin')(app,{pool,auth,roles});
require('./routes-extra')(app,{pool,auth,roles,resolvePlace:realData.resolvePlace,fetchOsmHotels:realData.fetchOsmHotels});
const frontendDist=path.join(__dirname,'..','frontend','dist');
app.use('/images',express.static(path.join(__dirname,'..','images'),{dotfiles:'deny'}));
if(fs.existsSync(frontendDist)){
  app.use(express.static(frontendDist,{dotfiles:'deny',index:'index.html',setHeaders(res,file){if(file.endsWith('.html'))res.setHeader('Cache-Control','no-store, no-cache, must-revalidate')}}));
}
app.use(express.static(path.join(__dirname,'..'),{dotfiles:'deny',index:'index.html',setHeaders(res,file){if(file.endsWith('.html'))res.setHeader('Cache-Control','no-store, no-cache, must-revalidate')}}));
if(fs.existsSync(path.join(frontendDist,'index.html'))){
  app.get(/^\/(?!api\/|images\/|assets\/|.*\.html$).*/,(req,res)=>{res.setHeader('Cache-Control','no-store, no-cache, must-revalidate');res.sendFile(path.join(frontendDist,'index.html'))});
}
app.use((err,_req,res,_next)=>{console.error('Request failed:',err.message);res.status(500).json({error:'Unexpected server error'})});
const port=Number(process.env.PORT||5000);if(require.main===module)app.listen(port,()=>console.log(`Koolkarni Trips server listening on http://localhost:${port}`));
module.exports={app,pool};












