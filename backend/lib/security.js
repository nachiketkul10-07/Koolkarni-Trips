'use strict';
const crypto=require('node:crypto');
function hashPassword(password){const salt=crypto.randomBytes(16).toString('hex');return new Promise((resolve,reject)=>crypto.scrypt(password,salt,64,(e,b)=>e?reject(e):resolve(`${salt}:${b.toString('hex')}`)))}
function verifyPassword(password,stored){const [salt,hex]=String(stored||'').split(':');if(!salt||!/^[a-f0-9]{128}$/i.test(hex||''))return Promise.resolve(false);return new Promise((resolve,reject)=>crypto.scrypt(password,salt,64,(e,b)=>{if(e)return reject(e);resolve(crypto.timingSafeEqual(b,Buffer.from(hex,'hex')))}))}
function hasRole(role,allowed){return Array.isArray(allowed)&&allowed.includes(role)}
module.exports={hashPassword,verifyPassword,hasRole};
