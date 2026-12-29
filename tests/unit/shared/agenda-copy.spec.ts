import { describe, expect, it } from 'vitest'
import { formatAgendasForClipboard } from '../../../shared/utils/agenda-copy'

describe('shared/utils/agenda-copy', () => {
  it('returns empty string for empty list', () => {
    expect(formatAgendasForClipboard([])).toBe('')
  })

  it('formats multiple agendas with week, meeting, completion, description, and deadline', () => {
    const result = formatAgendasForClipboard([
      {
        weekLabel: 'Pekan 5',
        statusLabel: 'Ongoing',
        meetingNo: 9,
        courseName: 'Arsitektur & Pemrograman Web',
        title: 'Implementasi Middleware Autentikasi JWT',
        description: 'Gunakan HTTP-only cookie dan proteksi CSRF dasar pada endpoint API.',
        deadlineLabel: 'Selasa, 29 Desember 2026 · 23:59 WIB',
        isCompleted: false,
      },
      {
        weekLabel: 'Pekan 6',
        statusLabel: 'Pekan 6',
        meetingNo: null,
        courseName: 'Sistem Informasi Enterprise (ERP)',
        title: 'Studi Kasus Integrasi Modul Inventori',
        description: null,
        deadlineLabel: 'Pekan 6',
        isCompleted: true,
      },
    ])

    expect(result).toBe(
      [
        '[Pekan 5 · Ongoing | Pertemuan 9] Arsitektur & Pemrograman Web',
        '• Implementasi Middleware Autentikasi JWT',
        '  Gunakan HTTP-only cookie dan proteksi CSRF dasar pada endpoint API.',
        '  Tenggat: Selasa, 29 Desember 2026 · 23:59 WIB',
        '',
        '[Pekan 6] Sistem Informasi Enterprise (ERP)',
        '• [Selesai] Studi Kasus Integrasi Modul Inventori',
        '  Tenggat: Pekan 6',
      ].join('\n'),
    )
  })
})
