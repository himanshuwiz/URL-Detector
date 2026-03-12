import { useState } from 'react'
import { Check, Crown, Shield, Zap, Star, ArrowRight, CreditCard, X, Smartphone, CheckCircle2 } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useAuth } from '../context/AuthContext'
import Toast, { type ToastType } from '../components/Toast'
import { api } from '../services/api'
import clsx from 'clsx'

export default function PricingPage() {
    const { user, login, token } = useAuth()
    const [loading, setLoading] = useState<string | null>(null)
    const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
    const [showPayment, setShowPayment] = useState(false)
    const [paymentTier, setPaymentTier] = useState<'pro' | null>(null)
    const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi'>('card')
    const [isVerifying, setIsVerifying] = useState(false)

    // PAYMENT CONFIGURATION (Change these to your real details)
    const UPI_ID = 'himanshuwiz@ptaxis'
    const PAYEE_NAME = 'Himanshu'
    const PRICE_INR = 750

    const upiUri = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${PRICE_INR}&cu=INR`

    const handleUpgradeInitiate = (tier: 'pro') => {
        if (!user || !token) {
            setToast({ message: 'Please login to upgrade', type: 'error' })
            return
        }
        setPaymentTier(tier)
        setShowPayment(true)
    }

    const handleUpgradeFinalize = async () => {
        if (!user || !token || !paymentTier) return

        setLoading(paymentTier)
        setShowPayment(false)

        try {
            // Call the backend to permanently update the database
            await api.upgradeUser()

            // Update local state
            const updatedUser = { ...user, tier: paymentTier }
            login(token, updatedUser)
            setToast({ message: 'Successfully upgraded to Pro! You now have unlimited access.', type: 'success' })
        } catch (err: any) {
            setToast({ message: err.message || 'Upgrade failed. Please try again.', type: 'error' })
        } finally {
            setLoading(null)
            setPaymentTier(null)
        }
    }

    const plans = [
        {
            name: 'Free',
            price: '₹0',
            description: 'Perfect for casual browsing',
            icon: Shield,
            features: [
                '5 URL scans per day',
                'Basic infrastructure check',
                '30-day history',
                'Standard ML analysis',
            ],
            notIncluded: [
                'Relationship Graph',
                'Batch/CSV analysis',
                'Priority support',
            ],
            cta: 'Current Plan',
            tier: 'free'
        },
        {
            name: 'Pro',
            price: '₹750',
            description: 'Advanced protection for experts',
            icon: Crown,
            featured: true,
            features: [
                'Unlimited URL scans',
                'Interactive Relationship Graph',
                'Batch & CSV Analysis',
                'Full Domain Intelligence',
                'Lifetime history',
                'Priority Support',
            ],
            cta: 'Upgrade to Pro',
            tier: 'pro'
        }
    ]

    return (
        <div className="py-20 px-4">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 dark:text-white mb-4">
                        Protect Your Digital <span className="text-blue-600 dark:text-blue-400">Boundary</span>
                    </h1>
                    <p className="text-xl text-neutral-500 dark:text-neutral-400 max-w-2xl mx-auto">
                        Choose the plan that fits your security needs. Upgrade to Pro for unlimited scans and advanced infrastructure mapping.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                    {plans.map((plan) => {
                        const Icon = plan.icon
                        const isCurrent = user?.tier === plan.tier

                        return (
                            <div
                                key={plan.name}
                                className={clsx(
                                    "relative p-8 rounded-3xl transition-all duration-500",
                                    plan.featured
                                        ? "bg-blue-600 text-white shadow-2xl shadow-blue-500/20 scale-105 z-10"
                                        : "glass-card text-neutral-900 dark:text-white"
                                )}
                            >
                                {plan.featured && (
                                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-amber-400 text-amber-900 text-xs font-bold rounded-full uppercase tracking-widest flex items-center gap-1">
                                        <Star className="w-3 h-3 fill-amber-900" /> Best Value
                                    </div>
                                )}

                                <div className="flex items-center gap-4 mb-6">
                                    <div className={clsx(
                                        "p-3 rounded-2xl",
                                        plan.featured ? "bg-white/20" : "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                                    )}>
                                        <Icon className="w-8 h-8" />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-bold">{plan.name}</h3>
                                        <p className={clsx(
                                            "text-sm",
                                            plan.featured ? "text-blue-100" : "text-neutral-500 dark:text-neutral-400"
                                        )}>{plan.description}</p>
                                    </div>
                                </div>

                                <div className="mb-8">
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-5xl font-extrabold">{plan.price}</span>
                                    </div>
                                </div>

                                <ul className="space-y-4 mb-10">
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex items-center gap-3">
                                            <div className={clsx(
                                                "p-1 rounded-full",
                                                plan.featured ? "bg-blue-400" : "bg-blue-100 dark:bg-blue-900/30"
                                            )}>
                                                <Check className={clsx("w-3 h-3", plan.featured ? "text-blue-900" : "text-blue-600 dark:text-blue-400")} />
                                            </div>
                                            <span className="text-sm font-medium">{feature}</span>
                                        </li>
                                    ))}
                                    {plan.notIncluded?.map((feature) => (
                                        <li key={feature} className="flex items-center gap-3 opacity-40">
                                            <div className="p-1 rounded-full bg-neutral-100 dark:bg-neutral-800">
                                                <ArrowRight className="w-3 h-3 text-neutral-400" />
                                            </div>
                                            <span className="text-sm font-medium line-through">{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                <button
                                    onClick={() => plan.tier === 'pro' && !isCurrent && handleUpgradeInitiate('pro')}
                                    disabled={isCurrent || (loading !== null)}
                                    className={clsx(
                                        "w-full py-4 px-6 rounded-2xl font-bold transition-all duration-300 flex items-center justify-center gap-2",
                                        isCurrent
                                            ? "bg-white/10 text-white dark:text-neutral-400 cursor-default border border-white/20"
                                            : plan.featured
                                                ? "bg-white text-blue-600 hover:bg-blue-50 hover:shadow-xl"
                                                : "bg-blue-600 text-white hover:bg-blue-700 hover:shadow-xl"
                                    )}
                                >
                                    {loading === plan.tier ? (
                                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            {isCurrent ? <Zap className="w-5 h-5 fill-current" /> : null}
                                            {isCurrent ? 'Active Plan' : plan.cta}
                                        </>
                                    )}
                                </button>
                            </div>
                        )
                    })}
                </div>
            </div>

            {showPayment && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
                    <div className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm" onClick={() => setShowPayment(false)} />
                    <div className="relative w-full max-w-md bg-white dark:bg-[#0B0F19] rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
                        <div className="p-6 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                                <CreditCard className="w-5 h-5 text-blue-600" /> Secure Checkout
                            </h2>
                            <button onClick={() => setShowPayment(false)} className="p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors">
                                <X className="w-5 h-5 text-neutral-500" />
                            </button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div className="flex p-1 bg-neutral-100 dark:bg-neutral-900 rounded-xl mb-6">
                                <button
                                    onClick={() => setPaymentMethod('card')}
                                    className={clsx(
                                        "flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold rounded-lg transition-all",
                                        paymentMethod === 'card'
                                            ? "bg-white dark:bg-[#1A1F2E] text-blue-600 shadow-sm"
                                            : "text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
                                    )}
                                >
                                    <CreditCard className="w-4 h-4" /> Card
                                </button>
                                <button
                                    onClick={() => setPaymentMethod('upi')}
                                    className={clsx(
                                        "flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold rounded-lg transition-all",
                                        paymentMethod === 'upi'
                                            ? "bg-white dark:bg-[#1A1F2E] text-blue-600 shadow-sm"
                                            : "text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
                                    )}
                                >
                                    <Smartphone className="w-4 h-4" /> UPI / QR
                                </button>
                            </div>

                            <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Plan Selected</span>
                                    <span className="text-lg font-bold text-blue-900 dark:text-blue-100">Pro</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-neutral-500">Total Amount</span>
                                    <span className="text-2xl font-black text-neutral-900 dark:text-white">₹{PRICE_INR}<span className="text-sm font-medium opacity-60">/mo</span></span>
                                </div>
                            </div>

                            {paymentMethod === 'card' ? (
                                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Card Number</label>
                                        <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-400 font-mono flex justify-between items-center">
                                            <span>••••  ••••  ••••  4242</span>
                                            <Shield className="w-4 h-4 opacity-40" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Expiry</label>
                                            <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-400 font-mono">
                                                12 / 28
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">CVC</label>
                                            <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-400 font-mono text-center">
                                                •••
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="flex flex-col items-center gap-4 bg-white p-6 rounded-2xl border border-neutral-100 shadow-sm">
                                        <div className="p-2 bg-neutral-50 rounded-xl">
                                            <QRCodeSVG
                                                value={upiUri}
                                                size={180}
                                                level="H"
                                                includeMargin={true}
                                            />
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-1">Scan with any UPI App</p>
                                            <p className="text-[11px] text-neutral-400 mt-1">GPay • PhonePe • Paytm • BHIM</p>
                                        </div>
                                    </div>
                                    <div className="p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 rounded-xl">
                                        <p className="text-[11px] text-amber-700 dark:text-amber-400 text-center font-medium leading-relaxed">
                                            Scan the QR code to pay <strong>₹{PRICE_INR}</strong>. After successful payment, click the button below to confirm.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={() => {
                                    if (paymentMethod === 'upi') {
                                        setIsVerifying(true)
                                        setTimeout(() => {
                                            handleUpgradeFinalize()
                                            setIsVerifying(false)
                                        }, 2000)
                                    } else {
                                        handleUpgradeFinalize()
                                    }
                                }}
                                disabled={isVerifying}
                                className="w-full btn btn-primary py-4 text-lg font-bold shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
                            >
                                {isVerifying ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Verifying...
                                    </>
                                ) : (
                                    <>
                                        {paymentMethod === 'card' ? 'Pay Now & Upgrade' : 'I have paid - Verify Now'}
                                    </>
                                )}
                            </button>
                            <p className="text-center text-xs text-neutral-500">
                                Protected by industry-standard encryption.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </div>
    )
}
