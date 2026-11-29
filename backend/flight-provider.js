'use strict';

// Amadeus announced that its Self-Service developer portal was decommissioned.
// Do not call the retired api.amadeus.com self-service contract. The Enterprise
// portal requires an agreement and provider-specific endpoint/contract details.
module.exports=async function searchFlightOffers(){
  return {
    offers:[],
    configured:false,
    source:'Amadeus Enterprise API (not configured)',
    warning:'No supported flight API contract is configured. Amadeus Self-Service was decommissioned; request Enterprise API access and integration documentation before enabling live calls.'
  };
};
