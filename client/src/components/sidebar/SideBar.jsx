import { Fragment, useState } from "react";
import { NavLink, useNavigate } from "react-router";
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { AiOutlineHome } from "react-icons/ai";
import { BiLogOut } from "react-icons/bi";
import { IoMdAddCircleOutline } from "react-icons/io";
import { ImProfile } from "react-icons/im";
import { IoAnalyticsSharp } from "react-icons/io5";
import { MdManageSearch } from "react-icons/md";
import { FaTasks, FaUsers } from "react-icons/fa";
import {
  FiPackage,
  FiChevronsLeft,
  FiChevronsRight,
  FiMenu,
  FiSettings,
  FiTrendingUp,
  FiX,
} from "react-icons/fi";
import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";
import useAdmin from "../../hooks/useAdmin";
import useBranding from "../../hooks/useBranding";

const BRAND = {
  forest: "#14532D",
  gold: "#D99A1A",
  leaf: "#16A34A",
  cream: "#FAF6EC",
};

const Spinner = ({ className = "h-4 w-4" }) => (
  <span
    aria-hidden="true"
    className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
  />
);

const SideBar = () => {
  const { logOut } = useAuth();
  const { isAdmin, isLoading: roleLoading } = useAdmin();
  const { branding, assets } = useBranding();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();

  const onLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logOut();
      toast.success("আপনি সফলভাবে লগআউট করেছেন!");
      setMobileOpen(false);
      navigate("/");
    } catch {
      toast.error("লগআউট করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const closeMobile = () => setMobileOpen(false);

  const baseItem =
    "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] focus-visible:ring-offset-1";
  const collapsedItem = "justify-center px-0";
  const inactiveItem =
    "text-[#14532D]/85 hover:bg-[#14532D]/10 hover:text-[#14532D]";
  const activeItem = "bg-[#14532D] text-white shadow-sm";

  const NavItem = ({ to, end = false, icon, label, onClick, collapsed }) => (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={({ isActive }) =>
        `${baseItem} ${collapsed ? collapsedItem : ""} ${
          isActive ? activeItem : inactiveItem
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute right-0 top-1/2 block h-6 w-1 -translate-y-1/2 rounded-l-full"
              style={{ backgroundColor: BRAND.gold }}
            />
          )}
          <span className="shrink-0" aria-hidden="true">
            {icon}
          </span>
          {!collapsed && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  );

  const adminLinks = [
    {
      to: "/dashboard/add-product",
      icon: <IoMdAddCircleOutline size={20} />,
      label: "নতুন আইটেম যুক্ত করুন",
    },
    {
      to: "/dashboard/manage-products",
      icon: <MdManageSearch size={20} />,
      label: "আইটেম ম্যানেজমেন্ট",
    },
    {
      to: "/dashboard/manage-order",
      icon: <FaTasks size={18} />,
      label: "অর্ডার ম্যানেজমেন্ট",
    },
    {
      to: "/dashboard/inventory",
      icon: <FiPackage size={20} />,
      label: "ইনভেন্টরি",
    },
    {
      to: "/dashboard/sales-report",
      icon: <FiTrendingUp size={20} />,
      label: "সেলস রিপোর্ট",
    },
    {
      to: "/dashboard/manage-users",
      icon: <FaUsers size={18} />,
      label: "ইউজার ম্যানেজমেন্ট",
    },
    {
      to: "/dashboard/admin-analytics",
      icon: <IoAnalyticsSharp size={20} />,
      label: "অ্যানালিটিক্স",
    },
    {
      to: "/dashboard/branding",
      icon: <FiSettings size={20} />,
      label: "ব্র্যান্ডিং ও হিরো",
    },
  ];

  const userLinks = [
    {
      to: "/dashboard/my-orders",
      icon: <FiPackage size={20} />,
      label: "আমার অর্ডার",
    },
  ];

  const renderNav = (onNavigate, collapsed = isCollapsed) => (
    <nav
      aria-label="ড্যাশবোর্ড নেভিগেশন"
      className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-3"
    >
      {roleLoading ? (
        <div className="space-y-2" aria-label="রোল লোড হচ্ছে">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-10 animate-pulse rounded-xl bg-[#14532D]/10 ${
                collapsed ? "w-full" : ""
              }`}
            />
          ))}
        </div>
      ) : (
        <>
          {!collapsed && (
            <div className="mb-1 mt-1 px-3 text-xs font-semibold uppercase tracking-wide text-[#14532D]/50">
              {isAdmin ? "অ্যাডমিন" : "আমার অ্যাকাউন্ট"}
            </div>
          )}

          {(isAdmin ? adminLinks : userLinks).map((item) => (
            <NavItem
              key={item.to}
              to={item.to}
              end
              icon={item.icon}
              label={item.label}
              onClick={onNavigate}
              collapsed={collapsed}
            />
          ))}
        </>
      )}

      <div
        className="my-2 border-t border-[#14532D]/10"
        aria-hidden="true"
      />

      <NavItem
        to="/dashboard/profile"
        end
        icon={<ImProfile size={20} />}
        label="প্রোফাইল"
        onClick={onNavigate}
        collapsed={collapsed}
      />
      <NavItem
        to="/"
        end
        icon={<AiOutlineHome size={20} />}
        label="হোম"
        onClick={onNavigate}
        collapsed={collapsed}
      />

      <div className="mt-auto pt-2">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          aria-busy={isLoggingOut}
          aria-label="লগআউট করুন"
          title="লগআউট"
          className={`${baseItem} w-full text-left text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 ${
            collapsed ? collapsedItem : ""
          }`}
        >
          <span className="shrink-0" aria-hidden="true">
            {isLoggingOut ? <Spinner /> : <BiLogOut size={20} />}
          </span>
          {!collapsed && (
            <span>{isLoggingOut ? "লগআউট হচ্ছে…" : "লগআউট"}</span>
          )}
        </button>
      </div>
    </nav>
  );

  const BrandMark = ({ size = "h-9 w-9", textSize = "text-xl" }) => (
    <div className="flex min-w-0 items-center gap-2">
      <img
        src={assets.mark}
        alt={`${branding.brandNameBn} লোগো`}
        className={`${size} shrink-0 object-contain`}
      />
      <span
        className={`noto-serif-bengali-normal truncate ${textSize}`}
        style={{ color: BRAND.forest }}
      >
        {branding.brandNameBn}
      </span>
    </div>
  );

  return (
    <>
      {/* ---------- Mobile top bar ---------- */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-[#14532D]/10 bg-[#FAF6EC]/95 px-4 py-3 backdrop-blur md:hidden">
        <BrandMark />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="মেনু খুলুন"
          aria-expanded={mobileOpen}
          aria-controls="mobile-sidebar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#14532D]/15 bg-white text-[#14532D] shadow-sm transition hover:bg-[#14532D]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
        >
          <FiMenu size={22} aria-hidden="true" />
        </button>
      </header>

      {/* Mobile slide-over drawer */}
      <Transition show={mobileOpen} as={Fragment}>
        <Dialog
          as="div"
          id="mobile-sidebar"
          className="relative z-50 md:hidden"
          onClose={closeMobile}
        >
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
              aria-hidden="true"
            />
          </TransitionChild>

          <div className="fixed inset-0 flex">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-250"
              enterFrom="-translate-x-full"
              enterTo="translate-x-0"
              leave="ease-in duration-200"
              leaveFrom="translate-x-0"
              leaveTo="-translate-x-full"
            >
              <DialogPanel className="flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#14532D]/10 bg-[#FAF6EC] px-4 py-3">
                  <DialogTitle className="sr-only">
                    ড্যাশবোর্ড মেনু
                  </DialogTitle>
                  <BrandMark />
                  <button
                    type="button"
                    onClick={closeMobile}
                    aria-label="মেনু বন্ধ করুন"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#14532D] transition hover:bg-[#14532D]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A]"
                  >
                    <FiX size={20} aria-hidden="true" />
                  </button>
                </div>
                {renderNav(closeMobile, false)}
              </DialogPanel>
            </TransitionChild>
          </div>
        </Dialog>
      </Transition>

      {/* Desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#14532D]/10 bg-white text-[#14532D] transition-[width] duration-300 md:flex ${
          isCollapsed ? "w-16" : "w-72"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#14532D]/10 bg-[#FAF6EC] px-3 py-3">
          {!isCollapsed && <BrandMark />}
          <button
            type="button"
            onClick={() => setIsCollapsed((s) => !s)}
            aria-label={
              isCollapsed ? "সাইডবার প্রসারিত করুন" : "সাইডবার সংকুচিত করুন"
            }
            aria-expanded={!isCollapsed}
            title={
              isCollapsed ? "সাইডবার প্রসারিত করুন" : "সাইডবার সংকুচিত করুন"
            }
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#14532D] transition hover:bg-[#14532D]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A1A] ${
              isCollapsed ? "mx-auto" : ""
            }`}
          >
            {isCollapsed ? (
              <FiChevronsRight size={20} aria-hidden="true" />
            ) : (
              <FiChevronsLeft size={20} aria-hidden="true" />
            )}
          </button>
        </div>

        {renderNav()}
      </aside>
    </>
  );
};

export default SideBar;
