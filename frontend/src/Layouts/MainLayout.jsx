import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";

export default function MainLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen lg:h-screen w-full bg-[#ECEEF2] p-3 sm:p-4 flex flex-col lg:flex-row gap-4 lg:overflow-hidden">
      <div className="lg:h-full shrink-0 flex">
        <Sidebar
          mobileMenuOpen={mobileMenuOpen}
          onCloseMobileMenu={() => setMobileMenuOpen(false)}
        />
      </div>

      <div className="flex-1 min-w-0 lg:h-full flex flex-col gap-4 lg:overflow-y-auto pr-0 lg:pr-1">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>

        <Footer />
      </div>
    </div>
  );
}
