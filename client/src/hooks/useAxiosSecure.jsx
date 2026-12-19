// src/hooks/useAxiosSecure.js
import axios from "axios";

const axiosSecure = axios.create({
  baseURL: import.meta.env.VITE_URL,
});

const clearAuthStorage = () => {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("auth_user");
    localStorage.removeItem("auth_user_min");
    localStorage.removeItem("is_admin"); // legacy key
    const adminKeys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith("is_admin")) adminKeys.push(key);
    }
    adminKeys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore storage errors
  }
};

// Request interceptor: attach token from localStorage (registered once)
axiosSecure.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem("token");
      if (!config.headers) config.headers = {};
      if (token) {
        if (typeof config.headers.set === "function") {
          config.headers.set("Authorization", `Bearer ${token}`);
        } else {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } else if (typeof config.headers.delete === "function") {
        config.headers.delete("Authorization");
        config.headers.delete("authorization");
      } else {
        delete config.headers.Authorization;
        delete config.headers.authorization;
      }
    } catch {
      // ignore storage errors
    }
    return config;
  },
  (err) => Promise.reject(err)
);

// Response interceptor: only 401 clears the session (403 is a permissions error)
axiosSecure.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    if (status === 401) {
      clearAuthStorage();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:logout"));
        if (window.location.pathname !== "/login") {
          window.location.assign("/login");
        }
      }
    }
    return Promise.reject(err);
  }
);

const useAxiosSecure = () => axiosSecure;

export default useAxiosSecure;
