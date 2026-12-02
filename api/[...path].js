// Función de Vercel: atiende todo lo que empieza con /api/ (formulario y panel de Martin).
import { manejar } from '../server/app.js'

export default function handler(req, res) {
  return manejar(req, res)
}
