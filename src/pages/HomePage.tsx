import { Link } from 'react-router-dom'
import { Shield, CheckCircle, Zap, Lock } from 'lucide-react'
import URLInput from '../components/URLInput'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function HomePage() {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const navigate = useNavigate()

  const handleAnalyze = (url: string) => {
    setIsAnalyzing(true)
    navigate(`/analyze?url=${encodeURIComponent(url)}`)
  }

  const features = [
    {
      icon: Zap,
      title: 'Instant Analysis',
      description: 'Get ML-powered risk assessment in seconds',
    },
    {
      icon: Shield,
      title: 'Comprehensive Checks',
      description: 'DNS, SSL, WHOIS, content analysis, and blocklists',
    },
    {
      icon: CheckCircle,
      title: 'Clear Results',
      description: 'Plain-language explanations with detailed feature breakdown',
    },
    {
      icon: Lock,
      title: 'Privacy First',
      description: 'Your URLs are analyzed securely and not stored by default',
    },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Hero Section */}
      <div className="text-center mb-16 relative">
        {/* Decorative background blur */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-blue-500/10 dark:bg-blue-600/10 blur-[100px] rounded-full -z-10 pointer-events-none" />

        <h1 className="text-4xl md:text-6xl font-extrabold text-neutral-900 dark:text-white mb-6 tracking-tight">
          Is that link <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">safe?</span>
        </h1>
        <p className="text-xl text-neutral-600 dark:text-neutral-400 mb-10 max-w-2xl mx-auto leading-relaxed">
          Get an instant, ML-powered URL risk check. Paste a link and our model will evaluate
          phishing risk using DNS, SSL, content signals and known blocklists.
        </p>

        <div className="max-w-2xl mx-auto mb-10">
          <URLInput onSubmit={handleAnalyze} isLoading={isAnalyzing} />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-neutral-600 dark:text-neutral-400">
          <div className="flex items-center gap-2 bg-white/50 dark:bg-[#1A1F2E]/50 px-4 py-2 rounded-full border border-white/20 dark:border-white/5 backdrop-blur-sm shadow-sm">
            <CheckCircle className="w-4 h-4 text-safe dark:text-safe-light" />
            <span>95%+ Accuracy</span>
          </div>
          <div className="flex items-center gap-2 bg-white/50 dark:bg-[#1A1F2E]/50 px-4 py-2 rounded-full border border-white/20 dark:border-white/5 backdrop-blur-sm shadow-sm">
            <CheckCircle className="w-4 h-4 text-safe dark:text-safe-light" />
            <span>Tested on 200k+ URLs</span>
          </div>
          <div className="flex items-center gap-2 bg-white/50 dark:bg-[#1A1F2E]/50 px-4 py-2 rounded-full border border-white/20 dark:border-white/5 backdrop-blur-sm shadow-sm">
            <CheckCircle className="w-4 h-4 text-safe dark:text-safe-light" />
            <span>Tri-Model Architecture</span>
          </div>
          <div className="flex items-center gap-2 bg-white/50 dark:bg-[#1A1F2E]/50 px-4 py-2 rounded-full border border-white/20 dark:border-white/5 backdrop-blur-sm shadow-sm">
            <CheckCircle className="w-4 h-4 text-safe dark:text-safe-light" />
            <span>Privacy Protected</span>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20 relative z-10">
        {features.map((feature, index) => {
          const Icon = feature.icon
          return (
            <div key={index} className="glass-card text-center group">
              <div className="inline-flex p-4 bg-blue-50 dark:bg-blue-900/30 rounded-2xl mb-5 group-hover:scale-110 group-hover:bg-blue-100 dark:group-hover:bg-blue-800/40 transition-all duration-300">
                <Icon className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-3">{feature.title}</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">{feature.description}</p>
            </div>
          )
        })}
      </div>

      {/* CTA Section */}
      <div className="text-center glass-card max-w-3xl mx-auto relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-indigo-600/5 dark:from-blue-400/5 dark:to-indigo-400/5" />
        <div className="relative z-10 p-8">
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-4">Ready to analyze in bulk?</h2>
          <p className="text-neutral-600 dark:text-neutral-400 mb-8 text-lg">
            Need to analyze multiple URLs at once? Check out our batch processing feature.
          </p>
          <Link to="/analyze" className="btn btn-primary text-lg px-8 py-3">
            Go to Analysis Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}

