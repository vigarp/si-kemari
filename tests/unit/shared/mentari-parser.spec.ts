import { describe, expect, it } from 'vitest'
import {
  extractNimFromJwt,
  getCourseSks,
  getMaxPertemuan,
  parseMentariAuth,
} from '#shared/utils/mentari-parser'

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = btoa(JSON.stringify(payload))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
  return `${header}.${body}.sig`
}

describe('shared/utils/mentari-parser', () => {
  const sampleJwt = makeFakeJwt({
    username: '251011700310',
    fullname: 'ADAM LUBIS',
    role: 'MAHASISWA',
    exp: 1999999999,
  })

  it('parses raw JWT, Bearer prefix, JSON array, JSON object, and quoted token', () => {
    expect(parseMentariAuth(sampleJwt)).toEqual({
      token: sampleJwt,
      nim: '251011700310',
      fullName: 'ADAM LUBIS',
      role: 'MAHASISWA',
      exp: 1999999999,
      valid: true,
    })

    expect(parseMentariAuth(`Bearer ${sampleJwt}`).valid).toBe(true)
    expect(parseMentariAuth(`"${sampleJwt}"`).nim).toBe('251011700310')

    const storageArray = JSON.stringify([
      { role: 'OTHER', token: 'other' },
      { role: 'MAHASISWA', token: sampleJwt },
    ])
    expect(parseMentariAuth(storageArray).token).toBe(sampleJwt)

    const objToken = JSON.stringify({ access_token: sampleJwt })
    expect(parseMentariAuth(objToken).token).toBe(sampleJwt)

    expect(extractNimFromJwt(sampleJwt)).toBe('251011700310')
  })

  it('handles invalid tokens safely', () => {
    expect(parseMentariAuth('').valid).toBe(false)
    expect(parseMentariAuth('not-a-jwt').valid).toBe(false)
    expect(parseMentariAuth('{broken json').valid).toBe(false)
    expect(parseMentariAuth('a.!!!.c').valid).toBe(false)
    expect(parseMentariAuth(JSON.stringify({ foo: 'bar' })).valid).toBe(false)
  })

  it('detects course SKS and maximum pertemuan count', () => {
    expect(getCourseSks(null)).toBe(2)
    expect(getCourseSks({ sks: 3 })).toBe(3)
    expect(getCourseSks({ jml_sks: 3 })).toBe(3)
    expect(getCourseSks({ coursename: '[3] Algoritma' })).toBe(3)
    expect(getCourseSks({ kode_course: '20261-03SIFE003-22SIF0103' })).toBe(3)
    expect(getCourseSks({ coursename: 'Pemrograman Java I' })).toBe(3)
    expect(getCourseSks({ coursename: 'Rekayasa Web' })).toBe(2)

    expect(getMaxPertemuan({ sks: 3 })).toBe(21)
    expect(getMaxPertemuan({ sks: 2 })).toBe(14)
  })
})
