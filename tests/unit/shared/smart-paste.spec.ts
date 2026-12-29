import { describe, expect, it } from 'vitest'
import { parseExcelStudentText } from '#shared/utils/smart-paste'

describe('shared/utils/smart-paste', () => {
  it('parses TSV, CSV, semicolon, and space-delimited rows', () => {
    const input = [
      'No\tNIM\tNama\tWA',
      '1\t251011700310\tADAM BURHANUDIN\t081234567890',
      '251011700333;AHMAD SANDI;+6281298765432',
      'ALI SOPYAN,251011700334',
      '251011700304 ANDINE NOVIA AZIZAH',
      'singleword',
      '',
      'onlyname\t081234567890',
    ].join('\n')

    const rows = parseExcelStudentText(input)
    expect(rows).toEqual([
      { nim: '251011700310', fullName: 'ADAM BURHANUDIN', phone: '6281234567890' },
      { nim: '251011700333', fullName: 'AHMAD SANDI', phone: '6281298765432' },
      { nim: '251011700334', fullName: 'ALI SOPYAN' },
      { nim: '251011700304', fullName: 'ANDINE NOVIA AZIZAH' },
    ])
  })

  it('handles empty input and quoted values', () => {
    expect(parseExcelStudentText('')).toEqual([])
    expect(parseExcelStudentText(null)).toEqual([])
    expect(parseExcelStudentText('"251011700382"\t\'APRILIAN DWI\'')).toEqual([
      { nim: '251011700382', fullName: 'APRILIAN DWI' },
    ])
  })
})
