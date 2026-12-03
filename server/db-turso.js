// Turso (libSQL) por HTTP, sin instalar paquetes: usa solo fetch (funciona en Vercel).
// Variables: TURSO_DATABASE_URL (libsql://tu-base-tu-usuario.turso.io) y TURSO_AUTH_TOKEN
import { ESTADOS } from './estados.js'

const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS inscripciones (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre    TEXT NOT NULL,
    whatsapp  TEXT NOT NULL,
    email     TEXT NOT NULL DEFAULT '',
    clase     TEXT NOT NULL DEFAULT '',
    nivel     TEXT NOT NULL DEFAULT '',
    mensaje   TEXT NOT NULL DEFAULT '',
    estado    TEXT NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo','contactado','inscripto','descartado')),
    nota      TEXT NOT NULL DEFAULT '',
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`
const INDICE = `CREATE INDEX IF NOT EXISTS idx_insc_estado ON inscripciones(estado, creado_en)`

const arg = (v) => (typeof v === 'number' ? { type: 'integer', value: String(Math.trunc(v)) } : { type: 'text', value: String(v ?? '') })
const valor = (c) => (c.type === 'null' ? null : c.type === 'integer' || c.type === 'float' ? Number(c.value) : c.value)

export async function abrirTurso(
  url = process.env.TURSO_DATABASE_URL,
  token = process.env.TURSO_AUTH_TOKEN
) {
  if (!url || !token) throw new Error('Faltan TURSO_DATABASE_URL y/o TURSO_AUTH_TOKEN.')
  const base = url.trim().replace(/^libsql:\/\//i, 'https://').replace(/\/$/, '')

  // Ejecuta una o varias sentencias en una sola llamada HTTP
  async function ejecutar(sentencias) {
    let res
    try {
      res = await fetch(`${base}/v2/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.trim()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [
            ...sentencias.map(([sql, args = []]) => ({ type: 'execute', stmt: { sql, args: args.map(arg) } })),
            { type: 'close' },
          ],
        }),
        signal: AbortSignal.timeout(15000),
      })
    } catch (e) {
      throw new Error(`No se pudo conectar con Turso: ${e.message}`)
    }
    if (res.status === 401 || res.status === 403) throw new Error('Turso rechazó el token (TURSO_AUTH_TOKEN incorrecto o vencido).')
    if (!res.ok) throw new Error(`Turso respondió ${res.status}: ${(await res.text()).slice(0, 200)}`)
    const data = await res.json()
    return sentencias.map((_, i) => {
      const r = data.results?.[i]
      if (!r || r.type === 'error') throw new Error(`Error de Turso: ${r?.error?.message || 'respuesta inválida'}`)
      const { cols = [], rows = [], affected_row_count = 0, last_insert_rowid = null } = r.response.result
      return {
        filas: rows.map((fila) => Object.fromEntries(cols.map((c, j) => [c.name, valor(fila[j])]))),
        cambios: affected_row_count,
        id: last_insert_rowid == null ? null : Number(last_insert_rowid),
      }
    })
  }
  const uno = async (sql, args) => (await ejecutar([[sql, args]]))[0]

  await ejecutar([[ESQUEMA], [INDICE]])

  return {
    async crear(d) {
      const r = await uno(
        `INSERT INTO inscripciones (nombre, whatsapp, email, clase, nivel, mensaje) VALUES (?, ?, ?, ?, ?, ?)`,
        [d.nombre, d.whatsapp, d.email, d.clase, d.nivel, d.mensaje]
      )
      return r.id
    },
    async obtener(id) {
      return (await uno(`SELECT * FROM inscripciones WHERE id = ?`, [id])).filas[0]
    },
    async actualizar(id, estado, nota) {
      return (await uno(`UPDATE inscripciones SET estado = ?, nota = ? WHERE id = ?`, [estado, nota, id])).cambios > 0
    },
    async borrar(id) {
      return (await uno(`DELETE FROM inscripciones WHERE id = ?`, [id])).cambios > 0
    },
    async listar({ q: texto = '', estado = '' } = {}) {
      const where = []
      const args = []
      if (ESTADOS.includes(estado)) {
        where.push('estado = ?')
        args.push(estado)
      }
      if (texto) {
        const like = `%${texto.replace(/[\\%_]/g, '\\$&')}%`
        where.push(`(nombre LIKE ? ESCAPE '\\' OR whatsapp LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR mensaje LIKE ? ESCAPE '\\')`)
        args.push(like, like, like, like)
      }
      const sql = `SELECT * FROM inscripciones ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT 2000`
      return (await uno(sql, args)).filas
    },
    async conteos() {
      const out = { total: 0, nuevo: 0, contactado: 0, inscripto: 0, descartado: 0 }
      for (const f of (await uno(`SELECT estado, COUNT(*) AS n FROM inscripciones GROUP BY estado`)).filas) {
        out[f.estado] = f.n
        out.total += f.n
      }
      return out
    },
    cerrar: async () => {},
  }
}
