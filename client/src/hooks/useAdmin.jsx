// src/hooks/useAdmin.js
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import useAuth from "./useAuth";
import useAxiosSecure from "./useAxiosSecure";

const LS_KEY = (email) => (email ? `is_admin:${email}` : "is_admin");

const readCached = (email) => {
  try {
    const raw = localStorage.getItem(LS_KEY(email));
    if (!raw) return undefined; // undefined → lets React Query consider it missing
    return JSON.parse(raw) === true; // ensure boolean
  } catch {
    return undefined;
  }
};

const writeCached = (email, val) => {
  try {
    if (!email) return;
    localStorage.setItem(LS_KEY(email), JSON.stringify(!!val));
  } catch {
    /* ignore */
  }
};

const clearAllCached = () => {
  try {
    localStorage.removeItem("is_admin");
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith("is_admin")) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
};

const useAdmin = () => {
  const { user, token, loading: authLoading } = useAuth();
  const axiosSecure = useAxiosSecure();

  const email = user?.email || "";
  const authToken = token || "";

  // seed from localStorage for instant UI (no "Login" → "Avatar" role flicker)
  const initial = email && authToken ? readCached(email) : undefined;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["isAdmin", email, authToken],
    enabled: !!email && !!authToken && !authLoading,
    initialData: initial,
    // Mark the localStorage seed as stale so React Query revalidates immediately
    initialDataUpdatedAt: initial !== undefined ? 0 : undefined,
    placeholderData: initial,
    staleTime: 5 * 60 * 1000, // 5 min
    gcTime: 30 * 60 * 1000, // 30 min
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async () => {
      try {
        const res = await axiosSecure.get(
          `/user/admin/${encodeURIComponent(email)}`
        );
        return Boolean(res?.data?.admin);
      } catch (err) {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          return false;
        }
        throw err;
      }
    },
  });

  // keep localStorage in sync with the latest answer; clear it on logout
  useEffect(() => {
    if (!email || !authToken) {
      clearAllCached();
      return;
    }
    if (typeof data === "boolean") {
      writeCached(email, data);
    }
  }, [email, authToken, data]);

  const adminLoading = authLoading || (isLoading && data === undefined);
  const isAdmin = !!email && !!authToken && Boolean(data);

  return { isAdmin, isLoading: adminLoading, error, refetch };
};

export default useAdmin;
