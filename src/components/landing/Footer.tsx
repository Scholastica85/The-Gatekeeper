import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative z-10 bg-[#0F0A1C] shadow-2xl shadow-black/20">
      <div className="max-w-6xl mx-auto py-10 md:py-16 px-4 sm:px-6 md:px-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyber-pink to-electric-violet flex items-center justify-center">
                <svg className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h12v14l-3-2-3 2-3-2-3 2V4z" />
                  <path d="M7 8.5h6M7 11.5h6" />
                </svg>
              </div>
              <span className="font-bold text-violet-100 text-sm">The Gatekeeper</span>
            </div>
            <p className="text-xs text-violet-300/40 leading-relaxed">
              Your personal finance guardian. Track, budget, and analyze with confidence.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-violet-300/60 uppercase tracking-wider mb-4">Product</h4>
            <ul className="space-y-2.5">
              <li><Link href="/" className="text-sm text-violet-300/40 hover:text-violet-100 transition-colors">Home</Link></li>
              <li><Link href="/login" className="text-sm text-violet-300/40 hover:text-violet-100 transition-colors">Sign In</Link></li>
              <li><Link href="/signup" className="text-sm text-violet-300/40 hover:text-violet-100 transition-colors">Sign Up</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-violet-300/60 uppercase tracking-wider mb-4">Features</h4>
            <ul className="space-y-2.5">
              <li><span className="text-sm text-violet-300/40">Expense Tracking</span></li>
              <li><span className="text-sm text-violet-300/40">Budgeting</span></li>
              <li><span className="text-sm text-violet-300/40">Analytics</span></li>
              <li><span className="text-sm text-violet-300/40">Reporting</span></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-violet-300/60 uppercase tracking-wider mb-4">Legal</h4>
            <ul className="space-y-2.5">
              <li><span className="text-sm text-violet-300/40">Privacy Policy</span></li>
              <li><span className="text-sm text-violet-300/40">Terms of Service</span></li>
              <li><span className="text-sm text-violet-300/40">Cookie Policy</span></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-violet-950/30 text-center">
          <p className="text-xs text-violet-300/30">
            The Gatekeeper &mdash; A Next.js 15 Authentication Architecture
          </p>
        </div>
      </div>
    </footer>
  );
}
