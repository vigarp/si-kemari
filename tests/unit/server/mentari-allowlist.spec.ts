import { describe, expect, it } from 'vitest'
import { validateMentariPath } from '../../../server/utils/mentari-allowlist'

describe('server/utils/mentari-allowlist', () => {
  it('allows valid Mentari API paths', () => {
    expect(validateMentariPath('user-course')).toEqual({
      valid: true,
      normalizedPath: 'user-course',
    })
    expect(validateMentariPath('/user-course/20261-03SIFE003-22SIF0103/')).toEqual({
      valid: true,
      normalizedPath: 'user-course/20261-03SIFE003-22SIF0103',
    })
    expect(validateMentariPath('forum/topic/abc-123_4')).toEqual({
      valid: true,
      normalizedPath: 'forum/topic/abc-123_4',
    })
    expect(validateMentariPath('forum/reply/98765')).toEqual({
      valid: true,
      normalizedPath: 'forum/reply/98765',
    })
  })

  it('blocks SSRF, traversal, control characters, and unlisted endpoints', () => {
    expect(validateMentariPath(null).valid).toBe(false)
    expect(validateMentariPath('').valid).toBe(false)
    expect(validateMentariPath('user-course/../../admin').valid).toBe(false)
    expect(validateMentariPath('https://evil.example/api').valid).toBe(false)
    expect(validateMentariPath('user-course\\secret').valid).toBe(false)
    expect(validateMentariPath('user-course?foo=bar').valid).toBe(false)
    expect(validateMentariPath('user-course#frag').valid).toBe(false)
    expect(validateMentariPath('user-course\nadmin').valid).toBe(false)
    expect(validateMentariPath('users/delete/1').valid).toBe(false)
  })
})
