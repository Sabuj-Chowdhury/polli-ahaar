import { Outlet } from "react-router";
import SideBar from "../components/sidebar/SideBar";

const Dashboard = () => {
  return (
    <div className="flex min-h-screen bg-[#FAF6EC] text-[#14532D]">
      {/* Sidebar (desktop rail + mobile top bar / drawer) */}
      <SideBar />

      {/* Content column: keeps main + footer in flow so the footer sits at the
          bottom on short pages and scrolls normally on long ones. */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <main className="min-w-0 flex-1 p-4 pt-20 sm:p-6 sm:pt-20 md:pt-6">
          <Outlet />
        </main>

        <footer className="border-t border-[#14532D]/10 px-4 py-4 text-center sm:px-6">
          <p className="hind-siliguri-regular text-xs text-[#14532D]/70 sm:text-sm">
            Developed by{" "}
            <a
              href="https://sabuj-chowdhury-portfolio.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded font-medium text-[#14532D] decoration-[#D99A1A] decoration-2 underline-offset-4 transition-colors hover:text-[#14532D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] focus-visible:ring-offset-2"
            >
              Sabuj Chowdhury
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Dashboard;
