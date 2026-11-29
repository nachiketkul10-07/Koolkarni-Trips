'use strict';

// Adapter boundary for an authorized railway feed. The passenger enquiry site
// is not an API contract; this adapter returns no fabricated service data.
module.exports=async function searchRailOptions(){return{offers:[],configured:false,source:'Authorized railway provider (not configured)',warning:'No authorized railway API contract or credentials are configured.'}};
