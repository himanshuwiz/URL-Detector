import { Shield, Info, Mail } from 'lucide-react'

export default function HelpPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-8">Help & Information</h1>

      <div className="space-y-6">
        {/* About */}
        <div className="glass-card">
          <div className="flex items-center gap-3 mb-4">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">About This Tool</h2>
          </div>
          <p className="text-neutral-700 dark:text-neutral-400 mb-4">
            This URL Phishing Detector uses machine learning to analyze URLs and assess their risk of being
            phishing attempts or malicious links. The model evaluates multiple signals including:
          </p>
          <ul className="list-disc list-inside space-y-2 text-neutral-700 dark:text-neutral-400">
            <li>Domain age and registration information (WHOIS)</li>
            <li>SSL certificate validity and issuer</li>
            <li>DNS records and patterns</li>
            <li>Content analysis and similarity to known phishing pages</li>
            <li>External blocklist checks</li>
            <li>URL structure and suspicious patterns</li>
          </ul>
        </div>

        {/* Model Info */}
        <div className="glass-card">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">Model Information</h2>
          </div>
          <div className="space-y-2 text-neutral-700 dark:text-neutral-400">
            <p>
              <strong>Version:</strong> 2.1
            </p>
            <p>
              <strong>Accuracy:</strong> 95%+ on test datasets
            </p>
            <p>
              <strong>Training Data:</strong> 200,000+ Verified URLs
            </p>
            <p>
              <strong>Last Updated:</strong> March 2026
            </p>
            <p className="mt-4">
              The model is continuously updated with new threat intelligence and user feedback. Results
              are provided for informational purposes and should be used as one factor in your security
              decision-making process.
            </p>
          </div>
        </div>

        {/* Limitations */}
        <div className="glass-card">
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-4">Limitations</h2>
          <ul className="list-disc list-inside space-y-2 text-neutral-700 dark:text-neutral-400">
            <li>
              The model cannot guarantee 100% accuracy. New phishing techniques may not be immediately
              detected.
            </li>
            <li>
              Analysis is based on URL characteristics and metadata. Dynamic content analysis requires
              visiting the page, which is not performed by default.
            </li>
            <li>
              Some legitimate sites may be flagged as suspicious due to shared characteristics with
              malicious sites.
            </li>
            <li>
              Results are based on the state of the URL at analysis time. URLs can change over time.
            </li>
          </ul>
        </div>

        {/* Privacy */}
        <div className="glass-card">
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-4">Privacy & Legal</h2>
          <p className="text-neutral-700 dark:text-neutral-400 mb-4">
            By default, URLs are analyzed without being stored. You can opt-in to store URLs in your
            history for convenience. Raw HTML content is not stored unless explicitly enabled in settings.
          </p>
          <p className="text-neutral-700 dark:text-neutral-400">
            This tool is provided as-is for security analysis purposes. Users are responsible for their
            own security decisions. The service does not guarantee the accuracy of results and is not
            liable for any damages resulting from the use of this tool.
          </p>
        </div>

        {/* Contact */}
        <div className="glass-card">
          <div className="flex items-center gap-3 mb-4">
            <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">Contact & Support</h2>
          </div>
          <p className="text-neutral-700 dark:text-neutral-400">
            For questions, bug reports, or feature requests, please contact the development team. If you
            encounter a false positive or false negative, use the "Report Issue" button on the analysis
            results page.
          </p>
        </div>
      </div>
    </div>
  )
}

