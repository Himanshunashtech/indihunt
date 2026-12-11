import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { profileOnboardingSchema } from '@/lib/validations'
import type { ProfileOnboardingInput } from '@/lib/validations'
import { profilesService } from '@/services/supabase/profiles.service'
import { compressImage } from '@/lib/storage/imageCompressor'
import { 
  Upload, 
  User, 
  Globe, 
  Check, 
  Flame, 
  Camera, 
  X,
  ShieldCheck
} from 'lucide-react'
import { IconBrandGithub, IconBrandTwitter } from '@tabler/icons-react'
import { toast } from 'sonner'


interface ProfileOnboardingModalProps {
  isOpen: boolean
  onClose: () => void
  initialName?: string
  initialAvatar?: string
  onSuccess?: () => void
}

export const ProfileOnboardingModal: React.FC<ProfileOnboardingModalProps> = ({
  isOpen,
  onClose,
  initialName = '',
  initialAvatar = '',
  onSuccess,
}) => {
  const [avatarPreview, setAvatarPreview] = useState<string>(initialAvatar)
  const [isCompressing, setIsCompressing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProfileOnboardingInput>({
    resolver: zodResolver(profileOnboardingSchema) as any,
    defaultValues: {
      fullName: initialName,
      username: initialName.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 18),
      headline: '',
      bio: '',
      avatarUrl: initialAvatar,
      websiteUrl: '',
      githubUrl: '',
      twitterUrl: '',
      agreePrivacyPolicy: false,
      isAgeConfirmed: false,
    },
  })

  // Pre-fill fields whenever modal opens with user data
  useEffect(() => {
    if (isOpen) {
      if (initialName) {
        setValue('fullName', initialName)
        setValue(
          'username',
          initialName.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 18)
        )
      }
      if (initialAvatar) {
        setValue('avatarUrl', initialAvatar)
      }
    }
  }, [isOpen, initialName, initialAvatar, setValue])

  const displayAvatar = avatarPreview || initialAvatar


  if (!isOpen) return null

  // Handle Avatar file change with instant WebP compression
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsCompressing(true)
    try {
      const compressed = await compressImage(file, 'avatar')
      setAvatarPreview(compressed.dataUrl)
      setValue('avatarUrl', compressed.dataUrl, { shouldValidate: true })
      toast.success(`✨ Avatar compressed to ${compressed.compressedSizeKb} KB (<30KB)`)
    } catch {
      toast.error('Failed to compress avatar image.')
    } finally {
      setIsCompressing(false)
    }
  }

  const onSubmit = async (data: ProfileOnboardingInput) => {
    setIsSubmitting(true)
    try {
      await profilesService.completeOnboarding(data)
      toast.success('🎉 Maker profile completed! Welcome to NextLunch.')
      onSuccess?.()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to complete profile onboarding')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-xl bg-[#1a1b1f] border border-[#2d3139] rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Glow Accent */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#ff6154] via-amber-400 to-[#ff6154]" />

        <div className="flex items-center justify-between pb-5 border-b border-zinc-800/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-lg bg-[#ff6154]/20 text-[#ff6154]">
                <Flame className="w-4 h-4 animate-pulse" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Maker Setup</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">Complete Your Maker Profile</h2>
            <p className="text-xs text-zinc-400">Set up your public persona, bio, and start shipping daily maker streaks.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-5 pt-5">
          {/* Avatar Upload with Compression Preview */}
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#141518] border border-zinc-800/80">
            <div className="relative w-16 h-16 rounded-2xl bg-zinc-800 border-2 border-dashed border-zinc-600 flex items-center justify-center overflow-hidden shrink-0 group">
              {displayAvatar ? (
                <img src={displayAvatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-7 h-7 text-zinc-500" />
              )}

              <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center cursor-pointer transition">
                <Camera className="w-4 h-4 text-white" />
                <span className="text-[9px] text-zinc-300 font-medium">Change</span>
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              </label>
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Maker Avatar</span>
                {isCompressing && <span className="text-[10px] text-amber-400 animate-pulse">Compressing WebP...</span>}
              </div>
              <p className="text-[11px] text-zinc-400">Auto-compressed under 30KB WebP for fast global CDN delivery.</p>
              <label className="inline-flex items-center gap-1.5 text-xs text-orange-400 hover:text-orange-300 font-medium cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Image</span>
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              </label>
            </div>
          </div>

          {/* Full Name & Username */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Full Name *</label>
              <input
                {...register('fullName')}
                placeholder="e.g. Satoshi Nakamoto"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#ff6154] transition"
              />
              {errors.fullName && <p className="text-xs text-rose-400">{errors.fullName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Username *</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-sm text-zinc-500 font-mono">@</span>
                <input
                  {...register('username')}
                  placeholder="maker_name"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white font-mono focus:outline-none focus:border-[#ff6154] transition"
                />
              </div>
              {errors.username && <p className="text-xs text-rose-400">{errors.username.message}</p>}
            </div>
          </div>

          {/* Tagline / Headline */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300">Tagline / Headline *</label>
              <span className="text-[10px] text-zinc-500">Short &amp; punchy one-liner</span>
            </div>
            <input
              {...register('headline')}
              placeholder="e.g. Building AI dev tools & shipping micro-SaaS"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#ff6154] transition"
            />
            {errors.headline && <p className="text-xs text-rose-400">{errors.headline.message}</p>}
          </div>

          {/* Bio */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300">Bio (Optional)</label>
              <span className="text-[10px] text-zinc-500">Your background &amp; interests</span>
            </div>
            <textarea
              {...register('bio')}
              rows={3}
              placeholder="Tell the community about what you love building, your tech stack, and your maker journey..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#ff6154] transition resize-none"
            />
            {errors.bio && <p className="text-xs text-rose-400">{errors.bio.message}</p>}
          </div>

          {/* Social Links */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
                <IconBrandGithub className="w-3.5 h-3.5 text-zinc-400" /> GitHub
              </label>
              <input
                {...register('githubUrl')}
                placeholder="https://github.com/..."
                className="w-full px-3 py-2 rounded-lg bg-[#141518] border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#ff6154]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
                <IconBrandTwitter className="w-3.5 h-3.5 text-zinc-400" /> X / Twitter
              </label>
              <input
                {...register('twitterUrl')}
                placeholder="https://x.com/..."
                className="w-full px-3 py-2 rounded-lg bg-[#141518] border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#ff6154]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-zinc-400" /> Website
              </label>
              <input
                {...register('websiteUrl')}
                placeholder="https://yourdomain.com"
                className="w-full px-3 py-2 rounded-lg bg-[#141518] border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#ff6154]"
              />
            </div>
          </div>

          {/* Required Confirmations: Privacy Policy & Age 16+ */}
          <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800/90 space-y-3">
            <div className="flex items-center gap-2 pb-1 text-xs font-semibold text-zinc-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Community &amp; Legal Confirmations</span>
            </div>

            {/* Privacy Policy Confirmation */}
            <div className="space-y-1">
              <label className="flex items-start gap-2.5 cursor-pointer group">
                <input
                  type="checkbox"
                  {...register('agreePrivacyPolicy')}
                  className="mt-0.5 w-4 h-4 rounded border-zinc-700 bg-zinc-900 text-[#ff6154] focus:ring-[#ff6154] focus:ring-offset-0 transition cursor-pointer"
                />
                <span className="text-xs text-zinc-300 group-hover:text-white transition leading-snug">
                  I agree to the <span className="text-orange-400 underline underline-offset-2">Privacy Policy</span> and <span className="text-orange-400 underline underline-offset-2">Terms of Service</span>.
                </span>
              </label>
              {errors.agreePrivacyPolicy && (
                <p className="text-xs text-rose-400 pl-6.5">{errors.agreePrivacyPolicy.message}</p>
              )}
            </div>

            {/* Age Confirmation (16+ years) */}
            <div className="space-y-1">
              <label className="flex items-start gap-2.5 cursor-pointer group">
                <input
                  type="checkbox"
                  {...register('isAgeConfirmed')}
                  className="mt-0.5 w-4 h-4 rounded border-zinc-700 bg-zinc-900 text-[#ff6154] focus:ring-[#ff6154] focus:ring-offset-0 transition cursor-pointer"
                />
                <span className="text-xs text-zinc-300 group-hover:text-white transition leading-snug">
                  I confirm that I am <strong className="text-white">older than 16 years of age</strong> (16+).
                </span>
              </label>
              {errors.isAgeConfirmed && (
                <p className="text-xs text-rose-400 pl-6.5">{errors.isAgeConfirmed.message}</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white text-xs font-bold transition shadow-lg shadow-[#ff6154]/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving Profile...' : 'Complete Onboarding & Join'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
