import Link from "next/link";

export default function Nav() {
  return (
    <nav className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-6 md:px-12 lg:px-20">
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-cyber-pink to-electric-violet shadow-lg shadow-cyber-pink/20 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h12v14l-3-2-3 2-3-2-3 2V4z" />
            <path d="M7 8.5h6M7 11.5h6" />
          </svg>
        </div>
        <span className="text-base sm:text-lg font-bold text-gray-900 tracking-tight">The Gatekeeper</span>
      </div>
      <div className="flex items-center gap-1 sm:gap-3">
        <Link
          href="/login"
          className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors duration-200"
        >
          Log In
        </Link>
        <Link
          href="/signup"
          className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-cyber-pink to-electric-violet rounded-lg shadow-sm shadow-cyber-pink/20 hover:shadow-md hover:shadow-cyber-pink/30 hover:brightness-110 active:brightness-95 active:scale-[0.97] transition-all duration-200"
        >
          Sign Up
        </Link>
      </div>
    </nav>
  );
}
