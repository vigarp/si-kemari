import { describe, expect, it } from 'vitest'
import {
  buildClassParticipationStats,
  buildDailyReplyActivity,
  buildPersonalReplyThreads,
  formatMentariTimestamp,
  type MentariReplyLike,
} from '../../../shared/utils/telemetri-analytics'

const sampleReplies: MentariReplyLike[] = [
  {
    id: 1,
    nim: '251011700088',
    konten: '<p>Jawaban pertama saya</p>',
    createdAt: '2026-09-01T12:50:00Z',
    mahasiswa: { nama_mahasiswa: 'VIGAR RIVAI PUTRA' },
    _topicJudul: 'pertemuan 1',
  },
  {
    id: 2,
    id_parent: 1,
    nim: '251011700088',
    konten: '<p>Tambahan jawaban</p>',
    createdAt: '2026-09-04T13:22:00Z',
    mahasiswa: { nama_mahasiswa: 'VIGAR RIVAI PUTRA' },
    _topicJudul: 'pertemuan 1',
  },
  {
    id: 3,
    id_parent: 1,
    id_dosen: 99,
    konten: '<p>Terima kasih atas jawabannya.</p>',
    createdAt: '2026-09-05T08:15:00Z',
    dosen: { nama_gelar: 'Dosen Aljabar, M.Kom.' },
    _topicJudul: 'pertemuan 1',
  },
  {
    id: 4,
    nim: '251011700310',
    konten: '<p>Jawaban teman</p>',
    created_at: '2026-09-05T09:00:00Z',
    nama_mahasiswa: 'ADAM LUBIS',
    _topicJudul: 'pertemuan 1',
  },
]

describe('shared/utils/telemetri-analytics', () => {
  it('formats valid timestamps into Indonesian short format and handles invalid input', () => {
    expect(formatMentariTimestamp(null)).toBe('')
    expect(formatMentariTimestamp('not-a-date')).toBe('')
    const formatted = formatMentariTimestamp('2026-09-01T12:50:00Z')
    expect(formatted).toContain('Sep 2026')
    expect(formatted).toMatch(/\d{2}\.\d{2}$/)
  })

  it('builds personal reply threads with nested self and lecturer replies', () => {
    const empty = buildPersonalReplyThreads(sampleReplies, '')
    expect(empty.myReplyCount).toBe(0)
    expect(empty.isEligible).toBe(false)

    const stats = buildPersonalReplyThreads(sampleReplies, '251011700088')
    expect(stats.myReplyCount).toBe(2)
    expect(stats.isEligible).toBe(true)
    expect(stats.topicBreakdown).toEqual({ 'pertemuan 1': 2 })
    expect(stats.threads).toHaveLength(2)
    expect(stats.threads[0]?.children).toHaveLength(2)
    expect(stats.threads[0]?.children[0]?.isSelf).toBe(true)
    expect(stats.threads[0]?.children[1]?.isDosen).toBe(true)
    expect(stats.lecturerReplies).toHaveLength(1)
    expect(stats.lecturerReplies[0]?.author).toBe('Dosen Aljabar, M.Kom.')
  })

  it('aggregates daily reply activity separating student and lecturer replies', () => {
    const activity = buildDailyReplyActivity(sampleReplies)
    expect(activity.totalReplies).toBe(4)
    expect(activity.totalStudentReplies).toBe(3)
    expect(activity.totalLecturerReplies).toBe(1)
    expect(activity.days.length).toBeGreaterThanOrEqual(3)
    expect(activity.days.some((d) => d.lecturerCount === 1)).toBe(true)
    expect(activity.days.every((d) => d.studentHeightPct <= 100 && d.lecturerHeightPct <= 100)).toBe(true)

    const noDates = buildDailyReplyActivity([{ id: 10, createdAt: 'invalid' }, { id: 11 }])
    expect(noDates.totalReplies).toBe(0)
    expect(noDates.days).toEqual([])
  })

  it('computes class participation KPIs and topic breakdown per student', () => {
    const stats = buildClassParticipationStats(
      [
        { nim: '251011700088', nama_mahasiswa: 'VIGAR RIVAI PUTRA' },
        { nim: '251011700310', nama_mahasiswa: 'ADAM LUBIS' },
        { nim: '251011700999', nama_mahasiswa: 'BELUM REPLY' },
      ],
      sampleReplies,
    )

    expect(stats.totalStudents).toBe(3)
    expect(stats.eligibleCount).toBe(1)
    expect(stats.partialCount).toBe(1)
    expect(stats.noneCount).toBe(1)
    expect(stats.needsReminderCount).toBe(2)
    expect(stats.percentage).toBe('33.3')
    expect(stats.students[0]?.topicBreakdown).toEqual({ 'pertemuan 1': 2 })
    expect(stats.students[0]?.status).toBe('eligible')
    expect(stats.students[1]?.status).toBe('partial')
    expect(stats.students[2]?.status).toBe('none')

    const empty = buildClassParticipationStats([], [])
    expect(empty.percentage).toBe('0.0')
  })
})
