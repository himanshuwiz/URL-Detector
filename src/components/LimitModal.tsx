import { UserPlus, Crown, LogIn } from 'lucide-react'
import { Link } from 'react-router-dom'
import Modal from './Modal'

interface LimitModalProps {
    isOpen: boolean
    onClose: () => void
    type: 'guest' | 'free'
}

export default function LimitModal({ isOpen, onClose, type }: LimitModalProps) {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={type === 'guest' ? 'Scan Limit Reached' : 'Premium Upgrade Required'}
        >
            <div className="text-center p-4">
                <div className="inline-flex items-center justify-center p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-6 relative">
                    {type === 'guest' ? (
                        <UserPlus className="w-12 h-12 text-blue-600 dark:text-blue-400" />
                    ) : (
                        <Crown className="w-12 h-12 text-amber-500 dark:text-amber-400" />
                    )}
                    <div className="absolute -top-1 -right-1">
                        <div className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full ring-2 ring-white dark:ring-[#0B0F19]">
                            LIMIT
                        </div>
                    </div>
                </div>

                <h3 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">
                    {type === 'guest' ? 'Unlock More Free Scans' : 'Unlock Professional Power'}
                </h3>

                <p className="text-neutral-600 dark:text-neutral-400 mb-8 leading-relaxed">
                    {type === 'guest'
                        ? "You've exhausted your guest limit of 5 scans. Sign up now for 5 more daily scans and a persistent history!"
                        : "You've reached your daily free limit. Upgrade to Pro for unlimited scans, bulk analysis, and infrastructure graphs!"}
                </p>

                <div className="flex flex-col gap-3">
                    {type === 'guest' ? (
                        <>
                            <Link
                                to="/register"
                                className="btn btn-primary w-full py-3 flex items-center justify-center gap-2"
                                onClick={onClose}
                            >
                                <UserPlus className="w-5 h-5" />
                                Create Free Account
                            </Link>
                            <Link
                                to="/login"
                                className="btn btn-secondary w-full py-2 flex items-center justify-center gap-2"
                                onClick={onClose}
                            >
                                <LogIn className="w-4 h-4" />
                                Already have an account?
                            </Link>
                        </>
                    ) : (
                        <Link
                            to="/pricing"
                            className="btn bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-none w-full py-3 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
                            onClick={onClose}
                        >
                            <Crown className="w-5 h-5" />
                            Upgrade to Pro
                        </Link>
                    )}

                    <button
                        onClick={onClose}
                        className="text-neutral-500 dark:text-neutral-500 text-sm hover:underline mt-2"
                    >
                        Maybe later
                    </button>
                </div>
            </div>
        </Modal>
    )
}
