import {readFile,mkdir,writeFile,unlink} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {randomBytes,pbkdf2Sync,randomUUID} from 'node:crypto';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
// Usage: npm run setup                          → local database (creates tables, then the Superadmin)
//        node scripts/setup.mjs --env staging    → staging database on Cloudflare (tables come from migrations)
//        node scripts/setup.mjs --env production → live database on Cloudflare
const target=process.argv.includes('--env')?process.argv[process.argv.indexOf('--env')+1]:'';
if(target&&!['staging','production'].includes(target))throw new Error('Use --env staging or --env production.');
const database=target==='staging'?'coreserve-crm-staging':'coreserve-crm';
if(target)process.stdout.write(`Creating the Superadmin (info@coreservegroup.co.uk) on the ${target} database. An existing account is left unchanged.\n`);
process.stdout.write('Enter initial Superadmin password on stdin (minimum 10 characters).\n');
const rl=createInterface({input:process.stdin});
for await(const line of rl){
 if(line.length<10||line.length>128)throw new Error('Password must be 10–128 characters.');
 const salt=randomBytes(16).toString('hex'),rounds=10000,hash=`pbkdf2$${rounds}$${salt}$${pbkdf2Sync(line,Buffer.from(salt,'hex'),rounds,32,'sha256').toString('hex')}`; // matches PASSWORD_ROUNDS in wrangler.jsonc
 await mkdir(path.join(root,'.local'),{recursive:true});const file=path.join(root,'.local/bootstrap.sql');
 const sql=await readFile(path.join(root,'migrations/0001_initial.sql'),'utf8');
 await writeFile(file,(target?'':sql)+`\nINSERT OR IGNORE INTO users(id,email,name,password,role,status,created) VALUES('${randomUUID()}','info@coreservegroup.co.uk','CoreServe Administrator','${hash}','Superadmin','Active','${new Date().toISOString()}');`);
 const command=path.join(root,'../node_modules/wrangler/bin/wrangler.js');
 const r=spawnSync(process.execPath,[command,'d1','execute',database,...(target?['--remote','--env',target,'--yes']:['--local']),'--file',file],{cwd:root,stdio:'inherit'});
 await unlink(file);if(r.status)process.exit(r.status);console.log(target?`Done. Sign in at https://${target==='staging'?'staging-app':'app'}.coreservegroup.co.uk with info@coreservegroup.co.uk.`:'Local database initialised. Existing accounts and passwords were preserved.');rl.close();break;
}
