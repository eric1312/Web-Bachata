// Servidor Node propio (para correr en tu compu o en un hosting con Node):  npm run server
import { createServer } from 'node:http'
import { manejar, obtenerDb } from './app.js'

const PORT = Number(process.env.PORT) || 3001

try {
  await obtenerDb()
} catch (e) {
  console.error('❌ No se pudo abrir la base de datos:', e.message)
  process.exit(1)
}

const server = createServer(manejar)
server.listen(PORT, () =>
  console.log(`✅ Servidor listo en http://localhost:${PORT}  (base: ${({ turso: 'Turso', sqlserver: 'SQL Server' })[(process.env.DB_PROVIDER || '').toLowerCase()] || process.env.DB_PATH || './server/data/martin.db'})`)
)

const salir = () => {
  server.close(async () => {
    await (await obtenerDb()).cerrar()
    process.exit(0)
  })
}
process.on('SIGINT', salir)
process.on('SIGTERM', salir)
