'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

test('customer, auth and portal pages are served by the same application origin',async()=>{
 const {app,pool}=require('../server');
 const server=app.listen(0,'127.0.0.1');
 try{
  await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject)});
  const base=`http://127.0.0.1:${server.address().port}`;
  const pages=['/','/index.html','/transport.html','/hotels.html','/bookings.html','/login.html','/signup.html','/profile.html','/checkout.html','/booking-view.html','/seat-selection.html','/admin.html','/operator.html','/feedback.html','/data-sources.html'];
  const results=await Promise.all(pages.map(async page=>{const response=await fetch(`${base}${page}`);return{page,status:response.status,type:response.headers.get('content-type'),body:await response.text()}}));
  for(const result of results){assert.equal(result.status,200,`${result.page} should be served`);assert.match(result.type,/text\/html/,`${result.page} should return HTML`);assert.match(result.body,/<body\b/i,`${result.page} should contain a document body`)}
  const nav=await fetch(`${base}/nav.js`);assert.equal(nav.status,200,'shared navigation JavaScript should load');
  const css=await fetch(`${base}/brand.css`);assert.equal(css.status,200,'shared stylesheet should load');
 }
 finally{await new Promise(resolve=>server.close(resolve));await pool.end()}
});
