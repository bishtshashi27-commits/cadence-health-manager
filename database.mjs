const schema=[
  'CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS checkins (user_id TEXT NOT NULL, date TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(user_id,date))',
  'CREATE TABLE IF NOT EXISTS plans (user_id TEXT NOT NULL, date TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(user_id,date))',
  'CREATE TABLE IF NOT EXISTS reminders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS conversations (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS insights (user_id TEXT NOT NULL, week TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(user_id,week))',
  'CREATE TABLE IF NOT EXISTS practice_sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, date TEXT NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS calendar_imports (user_id TEXT PRIMARY KEY, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS desktop_reminder_log (user_id TEXT NOT NULL, slot TEXT NOT NULL, PRIMARY KEY(user_id,slot))'
];
const columns={
  checkins:['user_id','date','data'],plans:['user_id','date','data'],
  reminders:['id','user_id','data'],conversations:['id','user_id','data'],
  insights:['user_id','week','data'],practice_sessions:['id','user_id','date','data'],
  calendar_imports:['user_id','data'],desktop_reminder_log:['user_id','slot']
};
export class StorageError extends Error {
  constructor(category, message="Unable to access Cadence storage. Check the database connection.") {
    super(message);
    this.category=category;
  }
}
const conflicts={checkins:'user_id,date',plans:'user_id,date',insights:'user_id,week',calendar_imports:'user_id'};
// The application uses the same parameterized statements with either database.
export function postgresStatement(statement) {
  let sql=statement.replace(/\browid\b/g,'seq');
  const insert=/^INSERT( OR REPLACE| OR IGNORE)? INTO (\w+) VALUES\s*\(([^)]*)\)/i.exec(sql);
  if(insert && columns[insert[2]]) {
    const [,kind='',table,values]=insert;
    let replacement='INSERT INTO '+table+' ('+columns[table].join(',')+') VALUES ('+values+')';
    if(kind.toUpperCase()===' OR REPLACE') {
      if(!conflicts[table]) throw Error('Unsupported replacement.');
      replacement+=' ON CONFLICT ('+conflicts[table]+') DO UPDATE SET data=EXCLUDED.data';
    } else if(kind.toUpperCase()===' OR IGNORE') replacement+=' ON CONFLICT DO NOTHING';
    sql=replacement+sql.slice(insert[0].length);
  }
  let index=0;
  return sql.replace(/\?/g,()=>'$'+(++index));
}
export function normalizeConnectionString(value) {
  let result=String(value).trim().replace(/^(?:export\s+)?DATABASE_URL\s*=\s*/i,'').trim();
  if(result.length>=2 && ((result[0]==='"' && result.at(-1)==='"') || (result[0]==="'" && result.at(-1)==="'"))) result=result.slice(1,-1).trim();
  return result;
}
export async function createDatabase({databasePath,connectionString,hosted=false,neonFactory}={}) {
  if(connectionString) {
    connectionString=normalizeConnectionString(connectionString);
    if(/^https?:\/\//i.test(connectionString)) throw new StorageError('website_url_entered');
    let returnMask=false;
    try {
      const url=new URL(connectionString);
      if(!['postgres:','postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) throw Error();
      if(/^([*•]+)$/.test(decodeURIComponent(url.password))) returnMask=true;
    } catch {throw new StorageError('invalid_connection_format');}
    if(returnMask) throw new StorageError('masked_connection_string');
    let neon;
    try {neon=neonFactory || (await import('@neondatabase/serverless')).neon;}
    catch {throw new StorageError('driver_unavailable');}
    let sql;
    try {sql=neon(connectionString);}
    catch {throw new StorageError('connection_initialization');}
    const definitions=schema.map(s=>/CREATE TABLE IF NOT EXISTS (reminders|conversations|practice_sessions) /.test(s)
      ?s.slice(0,-1)+', seq BIGSERIAL UNIQUE)':s);
    try {await sql.transaction(definitions.map(s=>sql.query(s,[])));}
    catch {throw new StorageError('schema_initialization');}
    return {rows:(statement,...args)=>sql.query(postgresStatement(statement),args),kind:'postgres'};
  }
  if(hosted) throw new StorageError('missing_database_url','Cadence needs a hosted database. Add DATABASE_URL in your hosting project.');
  const {DatabaseSync}=await import('node:sqlite');
  const {mkdirSync}=await import('node:fs');
  const path=await import('node:path');
  if(databasePath!==':memory:') mkdirSync(path.dirname(databasePath),{recursive:true});
  const db=new DatabaseSync(databasePath);
  db.exec('PRAGMA journal_mode = WAL');
  for(const statement of schema) db.exec(statement);
  return {rows:async(statement,...args)=>db.prepare(statement).all(...args),kind:'sqlite',close:()=>db.close()};
}
