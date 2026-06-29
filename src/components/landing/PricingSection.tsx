import Link from "next/link";

const TIERS = [
  {
    name: "Free",
    price: "$0",
    period: "Forever free",
    highlighted: false,
    features: [
      "Up to 50 expenses tracked",
      "Basic analytics & charts",
      "1 budget tracker",
      "Expense log view",
    ],
    cta: "Get Started",
    href: "/signup",
    ctaStyle: "border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300",
  },
  {
    name: "Pro",
    price: "$9",
    period: "Per month",
    highlighted: true,
    features: [
      "Unlimited expenses",
      "Full analytics suite",
      "Unlimited budgets",
      "Advanced filters & views",
      "Data export (CSV)",
    ],
    cta: "Subscribe",
    href: "/signup",
    ctaStyle: "bg-gradient-to-r from-cyber-pink to-electric-violet text-white shadow-sm shadow-cyber-pink/20 hover:shadow-lg hover:shadow-cyber-pink/30 hover:brightness-110",
  },
  {
    name: "Enterprise",
    price: "$29",
    period: "Per month",
    highlighted: false,
    features: [
      "Everything in Pro",
      "Multi-user accounts",
      "Priority support",
      "Custom integrations",
      "Dedicated onboarding",
    ],
    cta: "Contact Sales",
    href: "/signup",
    ctaStyle: "border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300",
  },
];

export default function PricingSection() {
  return (
    <section className="relative z-10 px-4 py-12 sm:px-6 md:px-12 lg:px-20 md:py-20">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-tight text-gray-900 mb-3 sm:mb-4">
            Simple Pricing
          </h2>
          <p className="text-gray-500 text-sm sm:text-base md:text-lg max-w-lg mx-auto px-2 sm:px-0">
            Start for free. Upgrade when you need more.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 max-w-4xl mx-auto">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`bg-white border rounded-2xl p-6 sm:p-8 flex flex-col ${
                tier.highlighted
                  ? "border-2 border-cyber-pink/40 shadow-lg shadow-cyber-pink/10 relative"
                  : "border-gray-200 shadow-sm hover:shadow-md"
              } transition-shadow duration-300`}
            >
              {tier.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyber-pink to-electric-violet text-white text-xs font-bold px-4 py-1 rounded-full">
                  POPULAR
                </div>
              )}
              <h3 className="text-lg font-semibold text-gray-900 mb-1">{tier.name}</h3>
              <p className="text-4xl font-extrabold text-gray-900 mb-1">{tier.price}</p>
              <p className="text-xs text-gray-500 mb-6">{tier.period}</p>
              <ul className="space-y-3 mb-8 flex-1">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-gray-600">
                    <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                href={tier.href}
                className={`w-full text-center px-6 py-3 text-sm font-semibold rounded-xl shadow-sm active:scale-[0.97] transition-all duration-200 ${tier.ctaStyle}`}
              >
                {tier.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
