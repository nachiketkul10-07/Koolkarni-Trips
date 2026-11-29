const test=require('node:test'),assert=require('node:assert/strict');const {isTransportMode,validStay,calculateTotal}=require('../lib/rules');
test('only supported transport modes are accepted',()=>{for(const m of ['bus','train','flight'])assert.equal(isTransportMode(m),true);assert.equal(isTransportMode('taxi'),false)});
test('stay dates require ISO dates in ascending order',()=>{assert.equal(validStay('2026-11-02','2026-11-05'),true);assert.equal(validStay('2026-11-05','2026-11-02'),false);assert.equal(validStay('tomorrow','2026-11-05'),false)});
test('server totals round tax to cents',()=>{assert.deepEqual(calculateTotal(199.99),{subtotal:199.99,tax:10,total:209.99});assert.throws(()=>calculateTotal(-2),RangeError)});
