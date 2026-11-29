function isTransportMode(mode){return ['bus','train','flight'].includes(mode)}
function validStay(checkIn,checkOut){return /^\d{4}-\d{2}-\d{2}$/.test(checkIn||'')&&/^\d{4}-\d{2}-\d{2}$/.test(checkOut||'')&&checkOut>checkIn}
function calculateTotal(subtotal,taxRate=.05){const amount=Number(subtotal);if(!Number.isFinite(amount)||amount<0)throw new RangeError('Subtotal must be non-negative');const tax=Number((amount*taxRate).toFixed(2));return {subtotal:amount,tax,total:Number((amount+tax).toFixed(2))}}
module.exports={isTransportMode,validStay,calculateTotal};
