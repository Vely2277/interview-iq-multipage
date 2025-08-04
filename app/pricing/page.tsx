import BottomNav from "@/components/bottom-nav";
import PricingPage from "@/components/pages/pricing-page";

export default function Pricing() {
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <main className="container mx-auto px-4 py-6 max-w-md">
        <PricingPage />
      </main>
      <BottomNav currentPage="pricing" />
    </div>
  );
}
