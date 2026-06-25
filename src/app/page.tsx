import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import FeaturesGrid from "@/components/landing/FeaturesGrid";
import PricingSection from "@/components/landing/PricingSection";
import CtaSection from "@/components/landing/CtaSection";
import Footer from "@/components/landing/Footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-white flex flex-col">
      <Nav />
      <Hero />
      <FeaturesGrid />
      <PricingSection />
      <CtaSection />
      <Footer />
    </main>
  );
}
