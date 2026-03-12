import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { isValidUrl, normalizeUrl } from '../utils/urlValidation'
import { AlertCircle } from 'lucide-react'

const urlSchema = z.object({
  url: z.string().min(1, 'URL is required').refine(
    (url) => isValidUrl(normalizeUrl(url)),
    'Please enter a valid URL (e.g., https://example.com)'
  ),
})

type URLFormData = z.infer<typeof urlSchema>

interface URLInputProps {
  onSubmit: (url: string) => void
  isLoading?: boolean
  placeholder?: string
}

export default function URLInput({ onSubmit, isLoading = false, placeholder = 'https://example.com' }: URLInputProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<URLFormData>({
    resolver: zodResolver(urlSchema),
  })

  const onFormSubmit = (data: URLFormData) => {
    const normalized = normalizeUrl(data.url)
    onSubmit(normalized)
  }

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        setValue('url', text, { shouldValidate: true })
      }
    } catch (err) {
      // Clipboard API not available or permission denied
    }
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="w-full">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative group">
            <div className="absolute inset-0 bg-blue-500/20 dark:bg-blue-400/10 rounded-xl blur-xl transition-all duration-300 group-hover:bg-blue-500/30 dark:group-hover:bg-blue-400/20" />
            <input
              {...register('url')}
              type="text"
              placeholder={placeholder}
              disabled={isLoading}
              className="relative w-full px-6 py-4 bg-white/80 dark:bg-[#1A1F2E]/80 backdrop-blur-md border border-white/40 dark:border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 shadow-sm text-lg outline-none pr-20 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
              aria-label="URL to analyze"
              aria-invalid={errors.url ? 'true' : 'false'}
              aria-describedby={errors.url ? 'url-error' : undefined}
            />
            <button
              type="button"
              onClick={handlePaste}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-neutral-500 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors p-2"
              disabled={isLoading}
              aria-label="Paste URL from clipboard"
            >
              Paste
            </button>
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary px-8 py-4 text-lg font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed sm:w-auto w-full transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-blue-500/25 relative overflow-hidden group"
          >
            <span className="relative z-10">{isLoading ? 'Analyzing...' : 'Analyze URL'}</span>
            <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-blue-600 to-indigo-600 translate-y-[100%] group-hover:translate-y-[0%] transition-transform duration-300 ease-out z-0" />
          </button>
        </div>
        {errors.url && (
          <div id="url-error" className="flex items-center gap-2 text-sm text-malicious font-medium bg-malicious-light/50 dark:bg-malicious-dark/20 text-malicious dark:text-red-400 px-4 py-2 rounded-lg backdrop-blur-sm border border-malicious/20 inline-flex" role="alert">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errors.url.message}</span>
          </div>
        )}
      </div>
    </form>
  )
}

