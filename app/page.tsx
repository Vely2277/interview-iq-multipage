import BottomNav from "@/components/bottom-nav";
import HomePage from "@/components/pages/home-page";

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <main className="container mx-auto px-4 py-6 max-w-md">
        <HomePage />
      </main>
      <BottomNav currentPage="home" />
    </div>
  );
}
