'use strict';
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
require('dotenv').config({path:path.join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');

function zipEntry(file,suffix){
  const zip=fs.readFileSync(file);let eocd=-1;
  for(let i=zip.length-22;i>=Math.max(0,zip.length-65558);i--)if(zip.readUInt32LE(i)===0x06054b50){eocd=i;break;}
  if(eocd<0)throw Error(`Bad ZIP archive: ${file}`);
  const count=zip.readUInt16LE(eocd+10);let offset=zip.readUInt32LE(eocd+16);
  for(let i=0;i<count;i++){
    if(zip.readUInt32LE(offset)!==0x02014b50)throw Error(`Bad ZIP entry in ${file}`);
    const method=zip.readUInt16LE(offset+10),compressed=zip.readUInt32LE(offset+20),nameLength=zip.readUInt16LE(offset+28),extraLength=zip.readUInt16LE(offset+30),commentLength=zip.readUInt16LE(offset+32),local=zip.readUInt32LE(offset+42),name=zip.toString('utf8',offset+46,offset+46+nameLength);
    if(name.toLowerCase().endsWith(suffix.toLowerCase())){const localName=zip.readUInt16LE(local+26),localExtra=zip.readUInt16LE(local+28),start=local+30+localName+localExtra,bytes=zip.subarray(start,start+compressed);if(method===0)return bytes;if(method===8)return zlib.inflateRawSync(bytes);throw Error(`Unsupported ZIP compression ${method}`);}
    offset+=46+nameLength+extraLength+commentLength;
  }
  throw Error(`Could not find ${suffix} in ${file}`);
}

async function main(){
  const geo=path.join(__dirname,'..','database','seeds','geonames');
  const db=await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'koolkarni_trips'});
  let total=0,india=0,batch=[];
  try{
    for(const [file,entry,source] of [[path.join(geo,'IN.zip'),'IN.txt','geonames-india'],[path.join(geo,'cities1000.zip'),'cities1000.txt','geonames-cities1000']]){
      const lines=zipEntry(file,entry).toString('utf8').split(/\r?\n/);
      for(const line of lines){
        if(!line)continue;const c=line.split('\t');if(c[6]!=='P'||!/^\d+$/.test(c[0])||!c[8])continue;
        const id=Number(c[0]),country=c[8],admin=c[10]||null;
        for(const raw of String(c[3]||'').split(',')){
          const alias=raw.normalize('NFC').trim();if(!alias||alias.length>200)continue;
          batch.push([id,alias,country,admin,source]);
          if(batch.length>=2000){await db.query('INSERT IGNORE INTO real_place_aliases(geoname_id,alias_name,country_code,admin1_code,dataset_source) VALUES ?',[batch]);total+=batch.length;india+=batch.reduce((n,r)=>n+(r[2]==='IN'?1:0),0);batch=[];if(total%100000<2000)console.log(`Processed ${total} alias rows (India ${india})`);}
        }
      }
      console.log(`Scanned ${entry}`);
    }
    if(batch.length){await db.query('INSERT IGNORE INTO real_place_aliases(geoname_id,alias_name,country_code,admin1_code,dataset_source) VALUES ?',[batch]);total+=batch.length;india+=batch.reduce((n,r)=>n+(r[2]==='IN'?1:0),0);}
    const [[counts]]=await db.query("SELECT COUNT(*) rows_imported,COUNT(DISTINCT geoname_id) places_with_aliases,SUM(country_code='IN') india_alias_rows FROM real_place_aliases");
    console.log(JSON.stringify({processedSourceAliasRows:total,indiaSourceAliasRows:india,final:counts},null,2));
  }finally{await db.end();}
}
if(require.main===module)main().catch(e=>{console.error('Alias import failed:',e.message);process.exitCode=1;});
module.exports={zipEntry};
