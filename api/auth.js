import { handle, body, checkLogin, sessionCookie, isLogged, httpError } from '../server/db.js'

// GET → ¿hay sesión? · POST {user, password} → entrar · DELETE → salir
export default handle(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET') return res.status(200).json({ logged: isLogged(req) })
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', sessionCookie(req, true))
    return res.status(200).json({ ok: true })
  }
  if (req.method !== 'POST') throw httpError(405, 'Método no permitido.')
  const { user, password } = body(req)
  if (!checkLogin(user, password)) {
    await new Promise((r) => setTimeout(r, 800)) // frena intentos repetidos
    throw httpError(401, 'Usuario o contraseña incorrectos.')
  }
  res.setHeader('Set-Cookie', sessionCookie(req))
  res.status(200).json({ ok: true })
})
