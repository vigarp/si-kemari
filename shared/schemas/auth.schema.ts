import { z } from 'zod'

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username atau NIM wajib diisi').max(64),
  password: z.string().min(1, 'Kata sandi wajib diisi').max(128),
  turnstileToken: z.string().trim().optional(),
})

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, 'Kata sandi lama wajib diisi').max(128),
  newPassword: z
    .string()
    .min(6, 'Kata sandi baru minimal 6 karakter')
    .max(128),
})

export const saveMentariTokenSchema = z.object({
  rawInput: z.string().trim().min(10, 'Token Mentari tidak valid').max(8192),
})

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
})

export type LoginInput = z.infer<typeof loginSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type SaveMentariTokenInput = z.infer<typeof saveMentariTokenSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
