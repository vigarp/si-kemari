import http2 from 'node:http2'
import { validateMentariPath } from '../utils/mentari-allowlist'

const MENTARI_BASE_URL = 'https://mentari.unpam.ac.id/api'
const REQUEST_TIMEOUT_MS = 15_000

function parsePositiveIntParam(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const num = Number.parseInt(String(value), 10)
  if (!Number.isInteger(num) || num <= 0 || num > 1000) return null
  return String(num)
}

function requestMentariHttp2(
  targetUrl: string,
  authHeader: string,
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const url = new URL(targetUrl)
    const client = http2.connect(url.origin)
    const normalizedAuth = authHeader.startsWith('Bearer ') ? authHeader : `Bearer ${authHeader}`

    const timer = setTimeout(() => {
      try {
        client.close()
      } catch {
        // ignore close errors
      }
      reject(new Error('Koneksi ke server Mentari timeout.'))
    }, REQUEST_TIMEOUT_MS)

    const req = client.request({
      ':method': 'GET',
      ':path': `${url.pathname}${url.search}`,
      ':authority': url.host,
      ':scheme': 'https',
      authorization: normalizedAuth,
      accept: 'application/json, text/plain, */*',
      'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      referer: 'https://mentari.unpam.ac.id/',
      'cache-control': 'no-cache',
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    })

    let rawData = ''
    req.setEncoding('utf8')

    req.on('response', (headers) => {
      req.on('data', (chunk: string) => {
        rawData += chunk
      })
      req.on('end', () => {
        clearTimeout(timer)
        try {
          client.close()
        } catch {
          // ignore
        }
        resolve({ status: Number(headers[':status'] ?? 200), text: rawData })
      })
    })

    req.on('error', (err) => {
      clearTimeout(timer)
      try {
        client.close()
      } catch {
        // ignore
      }
      reject(err)
    })
  })
}

function isCloudflareChallenge(body: string): boolean {
  return (
    body.includes('<title>Just a moment...</title>') ||
    body.includes('cf-mitigated') ||
    body.includes('_cf_chl_opt')
  )
}

export default defineEventHandler(async (event) => {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.trim()) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Header Authorization Bearer token Mentari wajib disertakan.',
    })
  }

  const query = getQuery(event)
  const rawPath = typeof query.path === 'string' ? query.path : ''
  const validation = validateMentariPath(rawPath)

  if (!validation.valid) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.reason ?? 'Path endpoint Mentari tidak valid.',
    })
  }

  const targetUrl = new URL(`${MENTARI_BASE_URL}/${validation.normalizedPath}`)
  const page = parsePositiveIntParam(query.page)
  const limit = parsePositiveIntParam(query.limit)
  if (page) targetUrl.searchParams.set('page', page)
  if (limit) targetUrl.searchParams.set('limit', limit)

  try {
    const res = await requestMentariHttp2(targetUrl.toString(), authHeader.trim())

    try {
      const data: unknown = JSON.parse(res.text)
      setResponseStatus(event, res.status)
      return data
    } catch {
      const cfBlocked = isCloudflareChallenge(res.text)
      setResponseStatus(event, res.status || 502)
      return {
        success: false,
        isCloudflare: cfBlocked,
        message: cfBlocked
          ? 'Cloudflare WAF memblokir server proxy. Gunakan gateway residensial atau coba beberapa saat lagi.'
          : 'Respons tidak terduga dari server Mentari UNPAM.',
      }
    }
  } catch (err) {
    throw createError({
      statusCode: 502,
      statusMessage:
        err instanceof Error ? `Gagal menghubungi server Mentari: ${err.message}` : 'Bad Gateway',
    })
  }
})
