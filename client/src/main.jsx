import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { broadcastQueryClient } from "@tanstack/query-broadcast-client-experimental";
import { Toaster } from "react-hot-toast";
import AuthProvider from "./provider/AuthProvider";
import { RouterProvider } from "react-router";
import router from "./routes/Routes";
import { CartProvider } from "./provider/CartProvider";
import BrandingProvider from "./provider/BrandingProvider";

// Dismiss the static first-load splash defined in index.html
const hideSplash = () => {
  const splash = document.getElementById("app-splash");
  if (!splash || splash.dataset.hiding === "true") return;
  splash.dataset.hiding = "true";
  splash.classList.add("is-hidden");
  splash.setAttribute("aria-hidden", "true");
  window.setTimeout(() => {
    splash.remove();
  }, 450);
};

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("App error boundary:", error, info);
    hideSplash();
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF6EC] px-4 text-center">
          <h1 className="noto-serif-bengali-normal text-3xl text-green-900">
            কিছু সমস্যা হয়েছে
          </h1>
          <p className="hind-siliguri-regular max-w-md text-gray-600">
            দুঃখিত, একটি অপ্রত্যাশিত সমস্যা ঘটেছে। অনুগ্রহ করে পেজটি রিলোড করুন।
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="hind-siliguri-medium rounded-xl bg-green-600 px-5 py-2.5 text-white transition hover:bg-green-700"
          >
            রিলোড করুন
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

// Sync queries across browser tabs
broadcastQueryClient({
  queryClient,
  broadcastChannel: "aadi-swad-query-sync",
});

// Safety net: never leave the splash stuck if rendering fails before commit
const splashSafetyTimer = window.setTimeout(hideSplash, 2500);

try {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <CartProvider>
            <BrandingProvider>
              <ErrorBoundary>
                <RouterProvider router={router} />
              </ErrorBoundary>
              <Toaster position="top-right" reverseOrder={false} />
            </BrandingProvider>
          </CartProvider>
        </QueryClientProvider>
      </AuthProvider>
    </StrictMode>
  );

  // Hide the splash shortly after React mounts. A plain timeout is used instead
  // of relying solely on requestAnimationFrame, which can be paused in
  // background/throttled tabs and leave the splash visible.
  window.setTimeout(() => {
    window.clearTimeout(splashSafetyTimer);
    hideSplash();
  }, 350);
} catch (error) {
  console.error("Failed to render app:", error);
  window.clearTimeout(splashSafetyTimer);
  hideSplash();
}
