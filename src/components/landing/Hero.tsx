import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative z-10 flex flex-col items-center justify-center px-6 pt-12 pb-14 md:pt-20 md:pb-20 text-center">
      <div className="max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 mb-8 rounded-full border border-gray-200 bg-gray-50 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-cyber-pink to-electric-violet animate-pulse" />
            Track
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-cyber-pink to-electric-violet animate-pulse" />
            Budget
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-cyber-pink to-electric-violet animate-pulse" />
            Analyze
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
  );
}
