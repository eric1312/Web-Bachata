// Elige la base de datos según DB_PROVIDER:  turso | sqlserver | sqlite (por defecto, solo en tu compu)
export async function abrirDb() {
  const proveedor = (process.env.DB_PROVIDER || 'sqlite').toLowerCase()
  if (proveedor === 'turso') return (await import('./db-turso.js')).abrirTurso()
  if (proveedor === 'sqlserver') return (await import('./db-sqlserver.js')).abrirSqlServer()
  if (process.env.VERCEL) throw new Error('Base de datos sin configurar: en Vercel definí DB_PROVIDER=turso (SQLite no funciona ahí).')
  return (await import('./db-sqlite.js')).abrirSqlite()
}