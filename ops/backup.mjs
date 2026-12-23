/** Online SQLite backup, including changes not yet checkpointed from the WAL. */
import {DatabaseSync,backup} from 'node:sqlite'
import {mkdirSync,mkdtempSync,chmodSync} from 'node:fs'
import {join} from 'node:path'
const [, ,source,directory]=process.argv
if(!source || !directory) {
  console.error('Usage: node ops/backup.mjs database.sqlite backup-directory')
  process.exit(2)
}
process.umask(0o077)
mkdirSync(directory,{recursive:true,mode:0o700})
const db=new DatabaseSync(source,{readOnly:true})
try {
  if(!db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name='players'").get())
    throw Error('Not a Castaway database.')
  const filename=join(mkdtempSync(join(directory,new Date().toISOString().replaceAll(':','-')+'-')),'castaway.sqlite')
  await backup(db,filename)
  chmodSync(filename,0o600)
  const copy=new DatabaseSync(filename,{readOnly:true})
  try {
    if(copy.prepare('PRAGMA quick_check').get().quick_check!=='ok') throw Error('SQLite integrity check failed.')
  } finally {copy.close()}
  console.log(filename)
} finally {db.close()}
