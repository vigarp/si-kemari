import { describe, expect, it } from 'vitest'
import { formatIndonesianDate, formatWhatsAppReport } from '#shared/utils/whatsapp-formatter'

const students = [
  { id: '1', nim: '25101', fullName: 'ADAM' },
  { id: '2', nim: '25102', fullName: 'BINTANG', isGuest: true },
  { id: '3', nim: '25103', fullName: 'DINI' },
  { id: '4', nim: '25104', fullName: 'EKA' },
]

const course = {
  name: 'Pemrograman Berorientasi Obyek',
  code: '22SIF0103',
  className: '03SIFE003',
  lecturer: 'Pak Harits',
  timeSlot: '07.40 - 09.20',
}

describe('shared/utils/whatsapp-formatter', () => {
  it('formats valid Indonesian date and handles invalid input', () => {
    expect(formatIndonesianDate('2026-09-05')).toContain('September 2026')
    expect(formatIndonesianDate('')).toBe('')
    expect(formatIndonesianDate('bad-date')).toBe('')
  })

  it('formats absent_only report with and without absent students', () => {
    const empty = formatWhatsAppReport({
      course,
      date: '2026-09-05',
      students,
      records: {},
    })
    expect(empty).toContain('Nihil (Semua mahasiswa hadir)')

    const withAbsences = formatWhatsAppReport({
      course,
      date: '2026-09-05',
      meetingNo: 3,
      customHeaderNote: 'Praktikum Lab',
      students,
      records: { '2': 'permit', '3': 'sick', '4': 'absent' },
      mode: 'absent_only',
      includeNim: true,
      includeGuestBadge: true,
    })
    expect(withAbsences).toContain('Pertemuan 3')
    expect(withAbsences).toContain('Catatan: Praktikum Lab')
    expect(withAbsences).toContain('25102 - BINTANG *(Revisi)*')
    expect(withAbsences).toContain('Izin (1)')
    expect(withAbsences).toContain('Sakit (1)')
    expect(withAbsences).toContain('Alpa (1)')
  })

  it('formats present_only and all modes including empty present list', () => {
    const presentOnly = formatWhatsAppReport({
      date: '2026-09-05',
      students,
      records: { '1': 'present', '2': 'absent', '3': 'absent', '4': 'absent' },
      mode: 'present_only',
      includeNim: false,
    })
    expect(presentOnly).toContain('*DAFTAR HADIR (1 orang):*')
    expect(presentOnly).toContain('1. ADAM')

    const nonePresent = formatWhatsAppReport({
      date: '2026-09-05',
      students,
      records: { '1': 'absent', '2': 'absent', '3': 'absent', '4': 'absent' },
      mode: 'present_only',
    })
    expect(nonePresent).toContain('Tidak ada mahasiswa hadir')

    const allEmptyPresent = formatWhatsAppReport({
      date: '2026-09-05',
      students,
      records: { '1': 'absent', '2': 'absent', '3': 'absent', '4': 'absent' },
      mode: 'all',
    })
    expect(allEmptyPresent).toContain('- Nihil')

    const allWithMixed = formatWhatsAppReport({
      date: '2026-09-05',
      students,
      records: { '1': 'present', '2': 'permit' },
      mode: 'all',
    })
    expect(allWithMixed).toContain('*REKAP LENGKAP PRESENSI (4 Mahasiswa):*')
    expect(allWithMixed).toContain('*2. IZIN (1):*')
  })
})
