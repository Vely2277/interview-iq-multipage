import BottomNav from "@/components/bottom-nav";
import CvPage from "@/components/pages/cv-page";

export default function CV() {
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <main className="container mx-auto px-4 py-6 max-w-md">
        <CvPage />
      </main>
      <BottomNav currentPage="cv" />
    </div>
  );
}
