import Link from "next/link";

export default function CtaSection() {
  return (
    <section className="relative z-10 px-4 py-12 sm:px-6 md:px-12 lg:px-20 md:py-20">
      <div className="max-w-3xl mx-auto text-center bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-3xl p-6 sm:p-8 md:p-12 relative overflow-hidden shadow-sm">
        <div className="relative">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-tight text-gray-900 mb-3 sm:mb-4">
            Ready to Take Control?
          </h2>
          <p className="text-gray-500 text-sm sm:text-base md:text-lg max-w-lg mx-auto mb-6 sm:mb-8 px-2 sm:px-0">
            Join The Gatekeeper today and start managing your finances like never before.
            No credit card required.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center justify-center w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-3.5 bg-gradient-to-r from-cyber-pink to-electric-violet text-white font-semibold rounded-xl shadow-sm shadow-cyber-pink/20 hover:shadow-lg hover:shadow-cyber-pink/30 hover:brightness-110 active:brightness-95 active:scale-[0.97] transition-all duration-200 text-sm sm:text-base"
          >
            Get Started Free
          </Link>
        </div>
      </div>
    </section>
  );
}
