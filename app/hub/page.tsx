import BottomNav from "@/components/bottom-nav";
import HubPage from "@/components/pages/hub-page";

export default function Hub() {
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <main className="container mx-auto px-4 py-6 max-w-md">
        <HubPage />
      </main>
      <BottomNav currentPage="hub" />
    </div>
  );
}
