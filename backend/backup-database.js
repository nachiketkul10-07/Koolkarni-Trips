'use strict';
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { pipeline } = require('node:stream/promises');

function optionValue(value) { return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`; }
async function main() {
  const dbName = process.env.DB_NAME || 'koolkarni_trips';
  if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error('Unsafe DB_NAME');
  const dump = process.env.MYSQLDUMP_PATH || 'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe';
  if (!fs.existsSync(dump)) throw new Error('mysqldump.exe was not found; set MYSQLDUMP_PATH');
  const directory = path.join(__dirname, '..', 'database', 'backups');
  fs.mkdirSync(directory, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const output = path.join(directory, `${dbName}-${stamp}.sql.gz`);
  const defaultsFile = path.join(os.tmpdir(), `kt-mysqldump-${process.pid}-${Date.now()}.cnf`);
  const config = ['[client]', `host=${optionValue(process.env.DB_HOST || 'localhost')}`, `port=${Number(process.env.DB_PORT || 3306)}`, `user=${optionValue(process.env.DB_USER || 'root')}`, `password=${optionValue(process.env.DB_PASS || '')}`, 'default-character-set=utf8mb4', ''].join('\n');
  fs.writeFileSync(defaultsFile, config, { mode: 0o600, flag: 'wx' });
  const out = fs.createWriteStream(output, { flags: 'wx' });
  const child = spawn(dump, [`--defaults-extra-file=${defaultsFile}`, '--single-transaction', '--quick', '--routines', '--triggers', '--events', '--hex-blob', '--databases', dbName], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk.toString(); if (stderr.length > 4000) stderr = stderr.slice(-4000); });
  try {
    await Promise.all([pipeline(child.stdout, zlib.createGzip({ level: 6 }), out), new Promise((resolve, reject) => child.once('error', reject).once('close', code => code === 0 ? resolve() : reject(new Error(`mysqldump exited ${code}: ${stderr.trim()}`)) ))]);
    const stat = fs.statSync(output);
    if (!stat.size) throw new Error('Backup output is empty');
    console.log(JSON.stringify({ backup: path.relative(path.join(__dirname, '..'), output).replaceAll('\\', '/'), bytes: stat.size, completedAt: new Date().toISOString(), overwrite: false }));
  } catch (error) { out.destroy(); if (fs.existsSync(output) && fs.statSync(output).size === 0) fs.unlinkSync(output); throw error; }
  finally { try { fs.unlinkSync(defaultsFile); } catch {} }
}
if (require.main === module) main().catch(error => { console.error(`Database backup failed: ${error.message}`); process.exitCode = 1; });
module.exports = { main };
