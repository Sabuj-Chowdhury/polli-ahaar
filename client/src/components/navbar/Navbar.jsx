// src/components/navbar/Navbar.jsx
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import {
  AiOutlineClose,
  AiOutlineMenu,
  AiOutlineShoppingCart,
} from "react-icons/ai";
import { FiChevronDown } from "react-icons/fi";
import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import useAdmin from "../../hooks/useAdmin";
import useBranding from "../../hooks/useBranding";
import { formatNumber } from "../../utils/format";

const NAV_LINKS = [
  { to: "/", label: "হোম", end: true },
  { to: "/all-products", label: "পণ্যসমূহ" },
  { to: "/about", label: "আমাদের সম্পর্কে" },
  { to: "/contact", label: "যোগাযোগ" },
];

const desktopLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-base transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
    isActive
      ? "hind-siliguri-semibold bg-brand-secondary text-brand-forest"
      : "hind-siliguri-medium text-brand-ink/85 hover:bg-brand-cream hover:text-brand-forest"
  }`;

const drawerLinkClass = ({ isActive }) =>
  `block rounded-xl px-3 py-3 text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 ${
    isActive
      ? "hind-siliguri-semibold bg-brand-secondary text-brand-forest"
      : "hind-siliguri-medium text-brand-ink hover:bg-brand-cream hover:text-brand-forest"
  }`;

const Avatar = ({ name, src, className = "h-9 w-9" }) => {
  const { assets } = useBranding();
  const [failed, setFailed] = useState(false);

  // Reset error state whenever the source changes
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const displayName = (name || "").trim();
  const initials = displayName
    ? displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join("")
    : "";

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} shrink-0 rounded-full border border-brand-border bg-brand-cream object-cover`}
      />
    );
  }

  if (initials) {
    return (
      <span
        aria-hidden="true"
        className={`${className} hind-siliguri-semibold inline-flex shrink-0 items-center justify-center rounded-full border border-brand-gold/40 bg-brand-secondary text-sm text-brand-forest`}
      >
        {initials}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-brand-border bg-brand-cream p-1`}
    >
      <img src={assets.mark} alt="" className="h-full w-full object-contain" />
    </span>
  );
};

const Navbar = ({ cartCount = 0 }) => {
  const { user, logOut } = useAuth();
  const { branding, assets } = useBranding();
  const cart = useCart();
  const count = cart?.count;
  const navigate = useNavigate();

  // Role check (runs only when user?.email exists)
  const { isAdmin, isLoading: adminLoading } = useAdmin();

  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef(null);
  const mobileDropdownRef = useRef(null);
  const mobileProfileBtnRef = useRef(null);

  // Custom auth exposes displayName/photoURL, DB profile may use name/image
  const userName = user?.displayName || user?.name || "";
  const userPhoto = user?.photoURL || user?.image || "";
  const userEmail = user?.email || "";

  const bubbleCount = typeof count === "number" ? count : cartCount;
  const cartLabel =
    bubbleCount > 0
      ? `কার্ট, ${formatNumber(bubbleCount)} টি পণ্য`
      : "কার্ট";

  const closeOverlays = () => {
    setDropdownOpen(false);
    setMenuOpen(false);
  };

  const onLogout = async () => {
    try {
      await logOut();
      toast.success("আপনি সফলভাবে লগআউট করেছেন!");
      navigate("/");
    } catch {
      toast.error("লগআউট করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      closeOverlays();
    }
  };

  const toggleDropdown = () => setDropdownOpen((prev) => !prev);

  const openMenu = () => {
    setDropdownOpen(false);
    setMenuOpen(true);
  };

  // Close profile dropdown on outside click / Escape
  useEffect(() => {
    if (!dropdownOpen) return;

    const handlePointerDown = (e) => {
      const target = e.target;
      if (dropdownRef.current?.contains(target)) return;
      if (mobileDropdownRef.current?.contains(target)) return;
      if (mobileProfileBtnRef.current?.contains(target)) return;
      setDropdownOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, {
      passive: true,
    });
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  const roleLinks = !adminLoading ? (
    <>
      {isAdmin ? (
        <NavLink
          to="/dashboard/manage-order"
          className="block rounded-xl px-4 py-2.5 text-sm text-brand-ink transition-colors hover:bg-brand-cream hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          onClick={() => setDropdownOpen(false)}
        >
          ড্যাশবোর্ড
        </NavLink>
      ) : (
        <NavLink
          to="/dashboard/my-orders"
          className="block rounded-xl px-4 py-2.5 text-sm text-brand-ink transition-colors hover:bg-brand-cream hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          onClick={() => setDropdownOpen(false)}
        >
          আমার অর্ডার
        </NavLink>
      )}
      <NavLink
        to="/dashboard/profile"
        className="block rounded-xl px-4 py-2.5 text-sm text-brand-ink transition-colors hover:bg-brand-cream hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
        onClick={() => setDropdownOpen(false)}
      >
        প্রোফাইল
      </NavLink>
    </>
  ) : null;

  return (
    <header className="sticky top-0 z-50 border-b border-brand-border/80 bg-brand-surface text-brand-ink shadow-sm">
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5"
      >
        {/* Logo + Brand */}
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          aria-label={`${branding.brandNameBn} — হোম`}
        >
          <img
            src={assets.mark}
            alt={`${branding.brandNameBn} লোগো`}
            width={48}
            height={48}
            className="h-11 w-11 rounded-xl border border-brand-border bg-brand-cream object-contain p-1 sm:h-12 sm:w-12"
          />
          <span className="noto-serif-bengali-normal text-xl leading-none text-brand-forest sm:text-2xl">
            {branding.brandNameBn}
          </span>
        </Link>

        {/* Center links (desktop) */}
        <div className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={desktopLinkClass}
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        {/* Right cluster (desktop): Cart + Auth */}
        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            to="/cart"
            className="relative inline-flex items-center justify-center rounded-xl border border-brand-border bg-brand-surface p-2.5 text-brand-ink transition-colors hover:bg-brand-cream hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            aria-label={cartLabel}
            title="কার্ট"
          >
            <AiOutlineShoppingCart size={20} aria-hidden="true" />
            {bubbleCount > 0 && (
              <span
                aria-hidden="true"
                className="hind-siliguri-semibold absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-gold px-1 text-[11px] text-brand-ink ring-2 ring-brand-surface"
              >
                {formatNumber(bubbleCount)}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={toggleDropdown}
                className="inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-2 py-1.5 text-brand-ink transition-colors hover:bg-brand-cream hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                aria-haspopup="menu"
                aria-expanded={dropdownOpen}
                aria-label={`প্রোফাইল মেনু (${userName || "ব্যবহারকারী"})`}
              >
                <Avatar name={userName} src={userPhoto} className="h-9 w-9" />
                <span className="hind-siliguri-medium hidden max-w-[110px] truncate text-sm lg:inline">
                  {userName.split(" ")?.[0] || "প্রোফাইল"}
                </span>
                <FiChevronDown
                  aria-hidden="true"
                  className={`hidden text-brand-neutral-600 transition-transform lg:inline ${
                    dropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  aria-label="প্রোফাইল মেনু"
                  className="absolute right-0 z-[60] mt-2 w-60 overflow-hidden rounded-2xl border border-brand-border bg-brand-surface p-1.5 text-brand-ink shadow-xl"
                >
                  <div className="px-3 py-2 text-sm">
                    <p className="noto-serif-bengali-normal truncate text-brand-forest">
                      {userName || "ব্যবহারকারী"}
                    </p>
                    {userEmail && (
                      <p className="hind-siliguri-regular mt-0.5 truncate text-xs text-brand-neutral-600">
                        {userEmail}
                      </p>
                    )}
                  </div>
                  <div className="my-1 border-t border-brand-border" />
                  {roleLinks}
                  <div className="my-1 border-t border-brand-border" />
                  <button
                    type="button"
                    onClick={onLogout}
                    className="block w-full rounded-xl px-4 py-2.5 text-left text-sm text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                  >
                    লগআউট
                  </button>
                </div>
              )}
            </div>
          ) : (
            <NavLink
              to="/login"
              className="hind-siliguri-semibold rounded-xl bg-brand-forest px-4 py-2 text-base text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              লগইন
            </NavLink>
          )}
        </div>

        {/* Mobile: cart + avatar + hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            className="relative inline-flex items-center justify-center rounded-xl border border-brand-border bg-brand-surface p-2 text-brand-ink transition-colors hover:bg-brand-cream hover:text-brand-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            aria-label={cartLabel}
            title="কার্ট"
          >
            <AiOutlineShoppingCart size={22} aria-hidden="true" />
            {bubbleCount > 0 && (
              <span
                aria-hidden="true"
                className="hind-siliguri-semibold absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-gold px-1 text-[10px] text-brand-ink ring-2 ring-brand-surface"
              >
                {formatNumber(bubbleCount)}
              </span>
            )}
          </Link>

          {user && (
            <button
              type="button"
              ref={mobileProfileBtnRef}
              onClick={toggleDropdown}
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              aria-label={`প্রোফাইল মেনু (${userName || "ব্যবহারকারী"})`}
              aria-haspopup="menu"
              aria-expanded={dropdownOpen}
              aria-controls="mobile-profile-menu"
            >
              <Avatar name={userName} src={userPhoto} className="h-9 w-9" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (menuOpen) setMenuOpen(false);
              else openMenu();
            }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-brand-surface text-brand-forest transition-colors hover:bg-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            aria-label={menuOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {menuOpen ? (
              <AiOutlineClose size={24} aria-hidden="true" />
            ) : (
              <AiOutlineMenu size={24} aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile profile dropdown (overlay, closes on outside click / Escape) */}
      {dropdownOpen && user && (
        <div
          ref={mobileDropdownRef}
          id="mobile-profile-menu"
          role="menu"
          aria-label="প্রোফাইল মেনু"
          className="absolute right-3 top-full z-[60] mt-2 w-64 overflow-hidden rounded-2xl border border-brand-border bg-brand-surface p-1.5 text-brand-ink shadow-xl md:hidden"
        >
          <div className="flex items-center gap-2.5 px-3 py-2">
            <Avatar name={userName} src={userPhoto} className="h-10 w-10" />
            <div className="min-w-0">
              <p className="noto-serif-bengali-normal truncate text-sm text-brand-forest">
                {userName || "ব্যবহারকারী"}
              </p>
              {userEmail && (
                <p className="hind-siliguri-regular truncate text-xs text-brand-neutral-600">
                  {userEmail}
                </p>
              )}
            </div>
          </div>
          <div className="my-1 border-t border-brand-border" />
          {roleLinks}
          <div className="my-1 border-t border-brand-border" />
          <button
            type="button"
            onClick={onLogout}
            className="block w-full rounded-xl px-4 py-2.5 text-left text-sm text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            লগআউট
          </button>
        </div>
      )}

      {/* ===== Mobile right-side drawer (Headless UI Dialog: focus trap + Escape + scroll lock) ===== */}
      <Dialog
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        className="relative z-[70] md:hidden"
      >
        <DialogBackdrop className="fixed inset-0 z-[70] bg-brand-ink/50" />
        <DialogPanel
          id="mobile-nav-drawer"
          className="fixed inset-y-0 right-0 z-[71] flex h-full w-[82vw] max-w-xs flex-col overflow-y-auto bg-brand-surface text-brand-ink shadow-2xl outline-none"
        >
          <DialogTitle className="sr-only">মোবাইল নেভিগেশন মেনু</DialogTitle>

          {/* Drawer header */}
          <div className="flex items-center justify-between gap-2 border-b border-brand-border px-4 py-3">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <img
                src={assets.mark}
                alt={`${branding.brandNameBn} লোগো`}
                width={40}
                height={40}
                className="h-9 w-9 rounded-lg border border-brand-border bg-brand-cream object-contain p-1"
              />
              <span className="noto-serif-bengali-normal text-lg text-brand-forest">
                {branding.brandNameBn}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-brand-border bg-brand-surface text-brand-forest transition-colors hover:bg-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              aria-label="মেনু বন্ধ করুন"
            >
              <AiOutlineClose size={20} aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="মোবাইল নেভিগেশন"
            className="flex flex-1 flex-col px-3 py-3"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={drawerLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </NavLink>
              ))}
            </div>

            {user ? (
              <>
                <div className="my-3 border-t border-brand-border" />
                <div className="flex items-center gap-3 px-2 pb-2">
                  <Avatar
                    name={userName}
                    src={userPhoto}
                    className="h-10 w-10"
                  />
                  <div className="min-w-0">
                    <p className="noto-serif-bengali-normal truncate text-sm text-brand-forest">
                      {userName || "ব্যবহারকারী"}
                    </p>
                    {userEmail && (
                      <p className="hind-siliguri-regular truncate text-xs text-brand-neutral-600">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  {!adminLoading && (
                    <>
                      {isAdmin ? (
                        <NavLink
                          to="/dashboard/manage-order"
                          className={drawerLinkClass}
                          onClick={() => setMenuOpen(false)}
                        >
                          ড্যাশবোর্ড
                        </NavLink>
                      ) : (
                        <NavLink
                          to="/dashboard/my-orders"
                          className={drawerLinkClass}
                          onClick={() => setMenuOpen(false)}
                        >
                          আমার অর্ডার
                        </NavLink>
                      )}
                      <NavLink
                        to="/dashboard/profile"
                        className={drawerLinkClass}
                        onClick={() => setMenuOpen(false)}
                      >
                        প্রোফাইল
                      </NavLink>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="hind-siliguri-medium block w-full rounded-xl px-3 py-3 text-left text-base text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                  >
                    লগআউট
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="my-3 border-t border-brand-border" />
                <NavLink
                  to="/login"
                  className="hind-siliguri-semibold block rounded-xl bg-brand-forest px-3 py-3 text-center text-base text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                  onClick={() => setMenuOpen(false)}
                >
                  লগইন
                </NavLink>
              </>
            )}
          </nav>
        </DialogPanel>
      </Dialog>
    </header>
  );
};

export default Navbar;
