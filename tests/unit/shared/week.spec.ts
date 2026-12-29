import { describe, expect, it } from 'vitest'
import {
  buildLmsUrl,
  buildPresensiUrl,
  computeActiveWeekInfo,
  getAgendaWeekStatus,
  getPekanLabel,
  getPekanNumber,
  getPekanSortOrder,
  parsePekanDateRange,
} from '#shared/utils/week'

describe('shared/utils/week', () => {
  it('maps roman numerals, UTS, UAS, numbers, and nullish values', () => {
    expect(getPekanNumber('I')).toBe(1)
    expect(getPekanNumber('viii')).toBe(8)
    expect(getPekanNumber('UTS')).toBe('UTS')
    expect(getPekanNumber('Pekan UTS')).toBe('UTS')
    expect(getPekanNumber('UAS')).toBe('UAS')
    expect(getPekanNumber('Pekan UAS')).toBe('UAS')
    expect(getPekanNumber('Pekan 12')).toBe(12)
    expect(getPekanNumber(5)).toBe(5)
    expect(getPekanNumber('invalid')).toBe(1)
    expect(getPekanNumber(null)).toBe(1)
    expect(getPekanNumber(undefined)).toBe(1)
  })

  it('computes sort order with UTS at 7.5 and UAS at 14.5', () => {
    expect(getPekanSortOrder('VII')).toBe(7)
    expect(getPekanSortOrder('UTS')).toBe(7.5)
    expect(getPekanSortOrder('VIII')).toBe(8)
    expect(getPekanSortOrder('XIV')).toBe(14)
    expect(getPekanSortOrder('UAS')).toBe(14.5)
  })

  it('formats week labels', () => {
    expect(getPekanLabel('UTS')).toBe('Pekan UTS')
    expect(getPekanLabel('UAS')).toBe('Pekan UAS')
    expect(getPekanLabel('III')).toBe('Pekan 3')
  })

  it('determines agenda week status relative to active week', () => {
    expect(getAgendaWeekStatus('VI', 'VII', 'ongoing')).toBe('past')
    expect(getAgendaWeekStatus('UTS', 'VII', 'ongoing')).toBe('upcoming')
    expect(getAgendaWeekStatus('VII', 'VII', 'ongoing')).toBe('ongoing')
    expect(getAgendaWeekStatus('VII', 'VII', 'upcoming')).toBe('upcoming')
  })

  it('parses single-month and cross-month Indonesian date ranges', () => {
    const cross = parsePekanDateRange('31 Agustus – 5 September 2026')
    expect(cross).not.toBeNull()
    expect(cross?.start.getMonth()).toBe(7)
    expect(cross?.start.getDate()).toBe(31)
    expect(cross?.end.getMonth()).toBe(8)
    expect(cross?.end.getDate()).toBe(5)

    const single = parsePekanDateRange('21 – 26 September 2026')
    expect(single).not.toBeNull()
    expect(single?.start.getDate()).toBe(21)
    expect(single?.end.getDate()).toBe(26)

    expect(parsePekanDateRange('31 Foo – 5 Bar 2026')).toBeNull()
    expect(parsePekanDateRange('1 – 5 Foo 2026')).toBeNull()
    expect(parsePekanDateRange('not a range')).toBeNull()
    expect(parsePekanDateRange(null)).toBeNull()
  })

  it('computes active week including Sunday buffer zone and bounds', () => {
    const weeks = [
      { weekCode: 'I', daringStartDate: '2026-08-31', daringEndDate: '2026-09-05' },
      { weekCode: 'II', daringStartDate: '2026-09-07', daringEndDate: '2026-09-12' },
    ]

    expect(computeActiveWeekInfo([], new Date('2026-09-01'))).toEqual({
      detectedIndex: 0,
      status: 'upcoming',
    })
    expect(computeActiveWeekInfo(weeks, new Date(2026, 7, 20))).toEqual({
      detectedIndex: 0,
      status: 'upcoming',
    })
    expect(computeActiveWeekInfo(weeks, new Date(2026, 8, 2, 10, 0))).toEqual({
      detectedIndex: 0,
      status: 'ongoing',
    })
    expect(computeActiveWeekInfo(weeks, new Date(2026, 8, 6, 12, 0))).toEqual({
      detectedIndex: 1,
      status: 'upcoming',
    })
    expect(computeActiveWeekInfo(weeks, new Date(2026, 9, 1))).toEqual({
      detectedIndex: 1,
      status: 'ongoing',
    })
    expect(computeActiveWeekInfo([{ weekCode: 'I', daringStartDate: 'bad', daringEndDate: 'bad' }])).toEqual({
      detectedIndex: 0,
      status: 'ongoing',
    })
  })

  it('builds Mentari LMS and MyUNPAM presensi URLs', () => {
    expect(buildLmsUrl('20261', '03SIFE003', '22SIF0103', 4)).toBe(
      'https://mentari.unpam.ac.id/u-courses/20261-03SIFE003-22SIF0103?accord_pertemuan=PERTEMUAN_4',
    )
    expect(buildLmsUrl('20261', '03SIFE003', '22SIF0103')).toBe(
      'https://mentari.unpam.ac.id/u-courses/20261-03SIFE003-22SIF0103',
    )
    expect(buildLmsUrl('20261', '03SIFE003', null)).toBe('https://mentari.unpam.ac.id/u-courses')

    expect(buildPresensiUrl('20261', '03SIFE003', '22SIF0103')).toBe(
      'https://my.unpam.ac.id/presensi/pertemuan/22SIF0103/03SIFE003/20261',
    )
    expect(buildPresensiUrl('20261', '03SIFE003', undefined)).toBe(
      'https://my.unpam.ac.id/presensi',
    )
  })
})
