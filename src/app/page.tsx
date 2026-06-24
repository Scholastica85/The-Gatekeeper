import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-white flex flex-col">
      {/* ── Nav bar ── */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 md:px-12 lg:px-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyber-pink to-electric-violet shadow-lg shadow-cyber-pink/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h12v14l-3-2-3 2-3-2-3 2V4z" />
              <path d="M7 8.5h6M7 11.5h6" />
            </svg>
          </div>
          <span className="text-lg font-bold text-gray-900 tracking-tight">The Gatekeeper</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors duration-200"
          >
            Log In
          </Link>
          <Link
            href="/signup"
            className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-cyber-pink to-electric-violet rounded-lg shadow-sm shadow-cyber-pink/20 hover:shadow-md hover:shadow-cyber-pink/30 hover:brightness-110 active:brightness-95 active:scale-[0.97] transition-all duration-200"
          >
            Sign Up
          </Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative z-10 flex flex-col items-center justify-center px-6 pt-12 pb-14 md:pt-20 md:pb-20 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 mb-8 rounded-full border border-gray-200 bg-gray-50 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500/70 animate-pulse" />
            Next.js 15 · React 19 · Supabase
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-gray-900 leading-tight mb-6">
            Take Control of{" "}
            <span className="bg-gradient-to-r from-cyber-pink to-electric-violet bg-clip-text text-transparent">
              Your Finances
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-500 leading-relaxed max-w-lg mx-auto mb-10">
            Track every expense, set smart budgets, and visualize your spending patterns with
            real-time analytics. The Gatekeeper puts you in charge of your money.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-gradient-to-r from-cyber-pink to-electric-violet text-white font-semibold rounded-xl shadow-sm shadow-cyber-pink/20 hover:shadow-lg hover:shadow-cyber-pink/30 hover:brightness-110 active:brightness-95 active:scale-[0.97] transition-all duration-200"
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl shadow-sm hover:bg-gray-50 hover:border-gray-300 active:bg-gray-100 active:scale-[0.97] transition-all duration-200"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="relative z-10 px-6 md:px-12 lg:px-20 py-14 md:py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-gray-900 mb-4">
              Everything You Need
            </h2>
            <p className="text-gray-500 text-base md:text-lg max-w-lg mx-auto">
              Powerful tools to manage, analyze, and optimize your personal finances.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-cyber-pink/30 hover:shadow-lg hover:shadow-cyber-pink/5 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-xl bg-cyber-pink/10 flex items-center justify-center mb-4 group-hover:bg-cyber-pink/20 transition-colors">
                <svg className="w-5 h-5 text-cyber-pink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Expense Tracking</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Log every transaction with categories, amounts, and dates. Filter by week, month, or view your complete history.
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-electric-violet/30 hover:shadow-lg hover:shadow-electric-violet/5 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-xl bg-electric-violet/10 flex items-center justify-center mb-4 group-hover:bg-electric-violet/20 transition-colors">
                <svg className="w-5 h-5 text-electric-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Smart Budgeting</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Set daily, weekly, and monthly budgets. Visual progress bars show you exactly how much you have left.
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-cyber-pink/30 hover:shadow-lg hover:shadow-cyber-pink/5 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-xl bg-cyber-pink/10 flex items-center justify-center mb-4 group-hover:bg-cyber-pink/20 transition-colors">
                <svg className="w-5 h-5 text-cyber-pink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Visual Analytics</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Beautiful donut charts and bar graphs reveal your spending habits at a glance. Spot trends instantly.
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-electric-violet/30 hover:shadow-lg hover:shadow-electric-violet/5 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-xl bg-electric-violet/10 flex items-center justify-center mb-4 group-hover:bg-electric-violet/20 transition-colors">
                <svg className="w-5 h-5 text-electric-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Metric Cards</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Key performance indicators at a glance &mdash; total spend, averages, highest expense, and category breakdowns.
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-cyber-pink/30 hover:shadow-lg hover:shadow-cyber-pink/5 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-xl bg-cyber-pink/10 flex items-center justify-center mb-4 group-hover:bg-cyber-pink/20 transition-colors">
                <svg className="w-5 h-5 text-cyber-pink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Secure Sessions</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                HTTP-only cookies, JWT authentication, and middleware route protection keep your financial data safe.
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-electric-violet/30 hover:shadow-lg hover:shadow-electric-violet/5 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-xl bg-electric-violet/10 flex items-center justify-center mb-4 group-hover:bg-electric-violet/20 transition-colors">
                <svg className="w-5 h-5 text-electric-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Customizable</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Toggle between views, change filter periods, and configure budgets to match your unique financial workflow.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="relative z-10 px-6 md:px-12 lg:px-20 py-14 md:py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-gray-900 mb-4">
              Simple Pricing
            </h2>
            <p className="text-gray-500 text-base md:text-lg max-w-lg mx-auto">
              Start for free. Upgrade when you need more.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="bg-white border border-gray-200 rounded-2xl p-8 flex flex-col shadow-sm hover:shadow-md transition-shadow duration-300">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Free</h3>
              <p className="text-4xl font-extrabold text-gray-900 mb-1">
                $0
              </p>
              <p className="text-xs text-gray-500 mb-6">Forever free</p>
              <ul className="space-y-3 mb-8 flex-1">
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Up to 50 expenses tracked
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Basic analytics & charts
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  1 budget tracker
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Expense log view
                </li>
              </ul>
              <Link
                href="/signup"
                className="w-full text-center px-6 py-3 text-sm font-semibold text-gray-700 border border-gray-200 rounded-xl shadow-sm hover:bg-gray-50 hover:border-gray-300 active:bg-gray-100 transition-all duration-200"
              >
                Get Started
              </Link>
            </div>

            <div className="bg-white border-2 border-cyber-pink/40 rounded-2xl p-8 flex flex-col relative shadow-lg shadow-cyber-pink/10">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyber-pink to-electric-violet text-white text-xs font-bold px-4 py-1 rounded-full">
                POPULAR
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Pro</h3>
              <p className="text-4xl font-extrabold text-gray-900 mb-1">
                $9
              </p>
              <p className="text-xs text-gray-500 mb-6">Per month</p>
              <ul className="space-y-3 mb-8 flex-1">
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Unlimited expenses
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Full analytics suite
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Unlimited budgets
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Advanced filters & views
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Data export (CSV)
                </li>
              </ul>
              <Link
                href="/signup"
                className="w-full text-center px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-cyber-pink to-electric-violet rounded-xl shadow-sm shadow-cyber-pink/20 hover:shadow-lg hover:shadow-cyber-pink/30 hover:brightness-110 active:brightness-95 active:scale-[0.97] transition-all duration-200"
              >
                Subscribe
              </Link>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-8 flex flex-col shadow-sm hover:shadow-md transition-shadow duration-300">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Enterprise</h3>
              <p className="text-4xl font-extrabold text-gray-900 mb-1">
                $29
              </p>
              <p className="text-xs text-gray-500 mb-6">Per month</p>
              <ul className="space-y-3 mb-8 flex-1">
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Everything in Pro
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Multi-user accounts
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Priority support
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Custom integrations
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Dedicated onboarding
                </li>
              </ul>
              <Link
                href="/signup"
                className="w-full text-center px-6 py-3 text-sm font-semibold text-gray-700 border border-gray-200 rounded-xl shadow-sm hover:bg-gray-50 hover:border-gray-300 active:bg-gray-100 transition-all duration-200"
              >
                Contact Sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="relative z-10 px-6 md:px-12 lg:px-20 py-14 md:py-20">
        <div className="max-w-3xl mx-auto text-center bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-3xl p-8 md:p-12 relative overflow-hidden shadow-sm">
          <div className="relative">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-gray-900 mb-4">
              Ready to Take Control?
            </h2>
            <p className="text-gray-500 text-base md:text-lg max-w-lg mx-auto mb-8">
              Join The Gatekeeper today and start managing your finances like never before.
              No credit card required.
            </p>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-gradient-to-r from-cyber-pink to-electric-violet text-white font-semibold rounded-xl shadow-sm shadow-cyber-pink/20 hover:shadow-lg hover:shadow-cyber-pink/30 hover:brightness-110 active:brightness-95 active:scale-[0.97] transition-all duration-200"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer (gradient background) ── */}
      <footer className="relative z-10 bg-[#0F0A1C] shadow-2xl shadow-black/20">
        <div className="max-w-6xl mx-auto py-12 md:py-16 px-6 md:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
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
    </main>
  );
}
