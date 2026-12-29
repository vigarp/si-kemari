import { clearSessionCookie } from '../../utils/auth-guard'

export default defineEventHandler((event) => {
  clearSessionCookie(event)
  return {
    success: true,
    message: 'Berhasil keluar.',
    data: null,
  }
})
