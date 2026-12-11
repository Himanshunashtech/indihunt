import { z } from 'zod'

const safeHttpUrl = (message: string) =>
  z.string().url(message).refine((val) => {
    try {
      const u = new URL(val)
      return u.protocol === 'http:' || u.protocol === 'https:'
    } catch {
      return false
    }
  }, { message: 'Only http:// and https:// URLs are allowed' })

// 1. Auth Schemas
export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const signUpSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(50),
})

// 2. Profile & Onboarding Schema
export const profileOnboardingSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username cannot exceed 24 characters')
    .regex(/^[a-z0-9_]+$/, 'Username can only contain lowercase letters, numbers, and underscores'),
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(60),
  headline: z.string().min(3, 'Tagline/Headline must be at least 3 characters').max(100, 'Headline cannot exceed 100 characters'),
  bio: z.string().max(500, 'Bio cannot exceed 500 characters').optional().default(''),
  avatarUrl: safeHttpUrl('Please provide a valid avatar URL or upload an image').optional().or(z.literal('')),
  websiteUrl: safeHttpUrl('Please enter a valid website URL').optional().or(z.literal('')),
  githubUrl: safeHttpUrl('Please enter a valid GitHub URL').optional().or(z.literal('')),
  twitterUrl: safeHttpUrl('Please enter a valid X / Twitter URL').optional().or(z.literal('')),
  agreePrivacyPolicy: z.boolean().refine((val) => val === true, {
    message: 'You must agree to the Terms of Service & Privacy Policy',
  }),
  isAgeConfirmed: z.boolean().refine((val) => val === true, {
    message: 'You must confirm that you are at least 16 years of age',
  }),
})


// 3. Product Submission Schema
export const productSubmissionSchema = z.object({
  name: z.string().min(2, 'Product name is required').max(40, 'Product name cannot exceed 40 characters'),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  tagline: z.string().min(10, 'Tagline must be at least 10 characters').max(80, 'Tagline cannot exceed 80 characters'),
  description: z.string().min(30, 'Please write at least 30 characters explaining your product').max(3000),
  websiteUrl: safeHttpUrl('Please provide a valid live product or demo URL'),
  githubUrl: safeHttpUrl('Please provide a valid GitHub repo URL').optional().or(z.literal('')),
  pricingType: z.enum(['free', 'freemium', 'paid', 'open_source']),
  categoryId: z.string().min(1, 'Please select a primary category'),
  iconUrl: z.string().min(1, 'Product icon or favicon is required'),
  makerFirstComment: z.string().min(20, "Maker's first comment should be at least 20 characters").max(1000),
  mediaUrls: z.array(safeHttpUrl('Please provide valid media URLs')).min(1, 'Please upload at least 1 screenshot or demo media').max(8),
})

// 4. Comment Schema
export const commentSchema = z.object({
  productId: z.string().uuid(),
  parentId: z.string().uuid().nullable().optional(),
  content: z.string().min(2, 'Comment cannot be empty').max(1000, 'Comment cannot exceed 1000 characters'),
  isMakerComment: z.boolean().default(false),
})

// 5. Daily Streak Check-in Schema
export const streakCheckInSchema = z.object({
  buildNote: z.string().max(280, 'Daily build note cannot exceed 280 characters').optional().default(''),
})

// Type Inference
export type LoginInput = z.infer<typeof loginSchema>
export type SignUpInput = z.infer<typeof signUpSchema>
export type ProfileOnboardingInput = z.infer<typeof profileOnboardingSchema>
export type ProductSubmissionInput = z.infer<typeof productSubmissionSchema>
export type CommentInput = z.infer<typeof commentSchema>
export type StreakCheckInInput = z.infer<typeof streakCheckInSchema>
