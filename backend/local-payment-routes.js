'use strict';
const crypto=require('node:crypto');

module.exports=function registerLocalPaymentRoutes(app,{pool,auth}){
  const enabled=()=>process.env.ENABLE_TEST_PAYMENTS==='true'||(process.env.NODE_ENV!=='production'&&process.env.ENABLE_TEST_PAYMENTS!=='false');
  const recordAudit=async(c,{actorId,entityType,entityId,action,oldState=null,newState=null,notes=null,ip=null})=>{await c.execute('INSERT INTO audit_trail(actor_user_id,entity_type,entity_id,action,old_state,new_state,notes,ip_address) VALUES(?,?,?,?,?,?,?,?)',[actorId||null,entityType,entityId,action,oldState?JSON.stringify(oldState):null,newState?JSON.stringify(newState):null,notes,ip?String(ip).slice(0,45):null])};
  const qrSecret=()=>process.env.SESSION_SECRET||'development-only-change-me';
  function signQrToken(payload){const b=Buffer.from(JSON.stringify(payload)).toString('base64url');return b+'.'+crypto.createHmac('sha256',qrSecret()).update(b).digest('base64url')}
  function verifyQrToken(raw){try{const [b,sig]=String(raw||'').split('.');if(!b||!sig)return null;const exp=crypto.createHmac('sha256',qrSecret()).update(b).digest();const got=Buffer.from(sig,'base64url');if(got.length!==exp.length||!crypto.timingSafeEqual(exp,got))return null;const d=JSON.parse(Buffer.from(b,'base64url').toString('utf8'));if(!d||d.exp<Date.now())return null;return d}catch{return null}}
  async function internalBooking(connection,booking){
    if(booking.type==='hotel'){
      const [[row]]=await connection.execute('SELECT h.data_source FROM hotel_booking_details d JOIN hotels h ON h.id=d.hotel_id WHERE d.booking_id=?',[booking.id]);
      return row?.data_source==='internal';
    }
    const [[row]]=await connection.execute('SELECT s.data_source FROM transport_booking_details d JOIN transport_trips t ON t.id=d.trip_id JOIN transport_services s ON s.id=t.service_id WHERE d.booking_id=?',[booking.id]);
    return row?.data_source==='internal';
  }
  app.post('/api/v1/bookings/:id/pay',auth,async(req,res)=>{
    if(!enabled())return res.status(503).json({error:'Local test payments are disabled. No payment was attempted.'});
    const c=await pool.getConnection();
    try{
      await c.beginTransaction();
      const [[booking]]=await c.execute('SELECT * FROM bookings WHERE id=? AND user_id=? FOR UPDATE',[req.params.id,req.user.id]);
      if(!booking)throw Object.assign(Error('Booking not found'),{status:404});
      const [[old]]=await c.execute("SELECT id,transaction_ref,status,amount FROM payments WHERE booking_id=? AND mode='demo' ORDER BY id DESC LIMIT 1",[booking.id]);
      if(booking.status==='confirmed'&&booking.payment_status==='paid'&&old?.status==='succeeded'){
        await c.commit();return res.json({booking:{id:booking.id,reference:booking.reference,status:booking.status,paymentStatus:booking.payment_status},payment:{status:'succeeded',mode:'demo',transactionRef:old.transaction_ref,amount:Number(old.amount),chargeTaken:false},alreadyCompleted:true});
      }
      if(booking.status!=='pending'||booking.payment_status!=='unpaid')throw Object.assign(Error('Only an unpaid pending booking can use local test payment.'),{status:409});
      if(!await internalBooking(c,booking))throw Object.assign(Error('Local test payment is limited to Koolkarni internal catalogue reservations.'),{status:409});
      const transactionRef=`KTTEST-${crypto.randomBytes(12).toString('hex').toUpperCase()}`;
      await c.execute("INSERT INTO payments(booking_id,transaction_ref,amount,status,mode) VALUES(?,?,?,'succeeded','demo')",[booking.id,transactionRef,booking.total]);
      await c.execute("UPDATE bookings SET status='confirmed',payment_status='paid' WHERE id=? AND status='pending' AND payment_status='unpaid'",[booking.id]);
      await recordAudit(c,{actorId:req.user.id,entityType:'booking',entityId:booking.id,action:'payment_confirmed',oldState:{status:booking.status,payment_status:booking.payment_status},newState:{status:'confirmed',payment_status:'paid',transactionRef},notes:`Payment settled (${transactionRef})`,ip:req.ip});
      await c.commit();
      res.json({booking:{id:booking.id,reference:booking.reference,status:'confirmed',paymentStatus:'paid'},payment:{status:'succeeded',mode:'demo',transactionRef,amount:Number(booking.total),chargeTaken:false},notice:'Local test payment recorded. No money was charged; this confirms only an internal Koolkarni Trips reservation.'});
    }catch(error){await c.rollback();res.status(error.status||500).json({error:error.status?error.message:'Local test payment failed'})}finally{c.release()}
  });

  app.post('/api/v1/bookings/:id/qr-session',auth,async(req,res)=>{
    if(!enabled())return res.status(503).json({error:'Local test payments are disabled.'});
    try{
      const [[booking]]=await pool.execute('SELECT id,user_id,reference,total,status,payment_status FROM bookings WHERE id=? AND user_id=?',[req.params.id,req.user.id]);
      if(!booking)return res.status(404).json({error:'Booking not found'});
      const exp=Date.now()+15*60*1000;
      const token=signQrToken({bid:Number(booking.id),uid:Number(booking.user_id),exp});
      res.json({token,expiresAt:exp,reference:booking.reference,total:Number(booking.total)});
    }catch{res.status(500).json({error:'Could not initialize QR payment session'})}
  });

  app.get('/api/v1/mobile-pay/details',async(req,res)=>{
    const data=verifyQrToken(req.query.token);
    if(!data)return res.status(401).json({error:'QR payment link is invalid or has expired.'});
    try{
      const [[booking]]=await pool.execute('SELECT id,reference,type,status,payment_status,total FROM bookings WHERE id=? AND user_id=?',[data.bid,data.uid]);
      if(!booking)return res.status(404).json({error:'Booking not found'});
      res.json({booking:{id:booking.id,reference:booking.reference,type:booking.type,status:booking.status,paymentStatus:booking.payment_status,total:Number(booking.total)}});
    }catch{res.status(500).json({error:'Could not load payment details'})}
  });

  app.post('/api/v1/mobile-pay/confirm',async(req,res)=>{
    if(!enabled())return res.status(503).json({error:'Local test payments are disabled.'});
    const data=verifyQrToken(req.body?.token);
    if(!data)return res.status(401).json({error:'QR payment link is invalid or has expired.'});
    const c=await pool.getConnection();
    try{
      await c.beginTransaction();
      const [[booking]]=await c.execute('SELECT * FROM bookings WHERE id=? AND user_id=? FOR UPDATE',[data.bid,data.uid]);
      if(!booking)throw Object.assign(Error('Booking not found'),{status:404});
      const [[old]]=await c.execute("SELECT id,transaction_ref,status,amount FROM payments WHERE booking_id=? AND mode='demo' ORDER BY id DESC LIMIT 1",[booking.id]);
      if(booking.status==='confirmed'&&booking.payment_status==='paid'&&old?.status==='succeeded'){
        await c.commit();return res.json({ok:true,booking:{id:booking.id,reference:booking.reference,status:booking.status,paymentStatus:booking.payment_status},alreadyCompleted:true});
      }
      if(booking.status!=='pending'||booking.payment_status!=='unpaid')throw Object.assign(Error('Booking is no longer awaiting payment.'),{status:409});
      if(!await internalBooking(c,booking))throw Object.assign(Error('QR payment is limited to Koolkarni internal catalogue reservations.'),{status:409});
      const transactionRef=`KTUPI-${crypto.randomBytes(10).toString('hex').toUpperCase()}`;
      await c.execute("INSERT INTO payments(booking_id,transaction_ref,amount,status,mode) VALUES(?,?,?,'succeeded','demo')",[booking.id,transactionRef,booking.total]);
      await c.execute("UPDATE bookings SET status='confirmed',payment_status='paid' WHERE id=? AND status='pending' AND payment_status='unpaid'",[booking.id]);
      await recordAudit(c,{actorId:data.uid,entityType:'booking',entityId:booking.id,action:'upi_qr_payment_confirmed',oldState:{status:booking.status,payment_status:booking.payment_status},newState:{status:'confirmed',payment_status:'paid',transactionRef},notes:`UPI QR payment settled (${transactionRef})`,ip:req.ip});
      await c.commit();
      res.json({ok:true,booking:{id:booking.id,reference:booking.reference,status:'confirmed',paymentStatus:'paid',transactionRef}});
    }catch(error){await c.rollback();res.status(error.status||500).json({error:error.status?error.message:'Mobile payment confirmation failed'})}finally{c.release()}
  });
  app.post('/api/v1/bookings/:id/cancel',auth,async(req,res)=>{
    const c=await pool.getConnection();
    try{
      await c.beginTransaction();
      const [[booking]]=await c.execute('SELECT * FROM bookings WHERE id=? AND user_id=? FOR UPDATE',[req.params.id,req.user.id]);
      if(!booking)throw Object.assign(Error('Booking not found'),{status:404});
      if(['cancelled','completed'].includes(booking.status))throw Object.assign(Error('Booking cannot be cancelled'),{status:409});
      const local=await internalBooking(c,booking);
      let eventDate;
      if(booking.type==='hotel'){const [[stay]]=await c.execute("SELECT DATE_FORMAT(check_in,'%Y-%m-%d') check_in FROM hotel_booking_details WHERE booking_id=?",[booking.id]);eventDate=new Date(`${stay.check_in}T00:00:00`)}
      else{const [[trip]]=await c.execute('SELECT departure_at FROM transport_booking_details d JOIN transport_trips t ON t.id=d.trip_id WHERE d.booking_id=?',[booking.id]);eventDate=new Date(trip.departure_at)}
      if(!Number.isFinite(eventDate.getTime())||eventDate.getTime()<=Date.now())throw Object.assign(Error('The booked journey or stay has started'),{status:409});
      let refundAmount=0,cancellationStatus='approved',paymentAction='not_applicable';
      if(booking.payment_status!=='unpaid'){
        if(!local||!enabled())throw Object.assign(Error('This paid booking requires its payment provider to process a refund. It was not cancelled and no refund was attempted.'),{status:503});
        const [[payment]]=await c.execute("SELECT id,mode,status FROM payments WHERE booking_id=? ORDER BY id DESC LIMIT 1 FOR UPDATE",[booking.id]);
        if(!payment||payment.mode!=='demo'||payment.status!=='succeeded')throw Object.assign(Error('No eligible local test payment was found; no refund was attempted.'),{status:503});
        const hours=Math.max(0,Math.floor((eventDate.getTime()-Date.now())/3600000));
        const [[policy]]=await c.execute('SELECT id,refund_percent FROM cancellation_policies WHERE type=? AND active=1 AND hours_before_departure<=? ORDER BY hours_before_departure DESC LIMIT 1',[booking.type,hours]);
        refundAmount=Number((Number(booking.total)*Number(policy?.refund_percent||0)/100).toFixed(2));
        const ref=`KTTEST-REFUND-${crypto.randomBytes(10).toString('hex').toUpperCase()}`;
        await c.execute("INSERT INTO refunds(booking_id,payment_id,amount,status,transaction_ref) VALUES(?,?,?,'succeeded',?)",[booking.id,payment.id,refundAmount,ref]);
        await c.execute("UPDATE payments SET status=? WHERE id=?",[refundAmount>=Number(booking.total)?'refunded':'partially_refunded',payment.id]);
        cancellationStatus='refunded';paymentAction='local_test_refund';
        await c.execute('UPDATE bookings SET payment_status=? WHERE id=?',[refundAmount>=Number(booking.total)?'refunded':'partially_refunded',booking.id]);
      }
      const [cancel]=await c.execute('INSERT INTO cancellations(booking_id,requested_by,reason,status,refund_amount) VALUES(?,?,?,?,?)',[booking.id,req.user.id,String(req.body?.reason||'').slice(0,500)||null,cancellationStatus,refundAmount]);
      await c.execute("UPDATE bookings SET status='cancelled' WHERE id=?",[booking.id]);
      await c.execute('DELETE FROM seat_reservations WHERE booking_id=?',[booking.id]);
      await recordAudit(c,{actorId:req.user.id,entityType:'booking',entityId:booking.id,action:'cancel_booking',oldState:{status:booking.status,payment_status:booking.payment_status},newState:{status:'cancelled',refundAmount,paymentAction},notes:String(req.body?.reason||'').slice(0,200)||'Booking cancelled & inventory released',ip:req.ip});
      await c.commit();
      res.json({status:'cancelled',refundAmount,paymentAction,cancellationId:cancel.insertId,testRefund:paymentAction==='local_test_refund',notice:paymentAction==='local_test_refund'?'Test refund recorded locally; no money moved.':'Unpaid internal reservation cancelled; no refund was required.'});
    }catch(error){await c.rollback();res.status(error.status||500).json({error:error.status?error.message:'Cancellation failed'})}finally{c.release()}
  });
};
