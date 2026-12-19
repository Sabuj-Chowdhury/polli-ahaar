// src/provider/AuthProvider.jsx
import { useEffect, useState } from "react";
import useAxiosPublic from "../hooks/useAxiosPublic";
import AuthContext from "../context/AuthContext";

const TOKEN_KEY = "token";
const USER_KEY = "auth_user";

/** Add compatibility aliases used by existing components */
const normalizeUser = (rawUser) => {
  if (!rawUser || typeof rawUser !== "object") return null;
  return {
    ...rawUser,
    displayName: rawUser.name || rawUser.displayName || "",
    photoURL: rawUser.image || rawUser.photoURL || "",
  };
};

const readStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
};

const readCachedUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return normalizeUser(JSON.parse(raw));
  } catch {
    return null;
  }
};

const clearStoredSession = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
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

const writeStoredSession = (token, user) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(readStoredToken);
  const [user, setUser] = useState(() =>
    readStoredToken() ? readCachedUser() : null
  );
  // Only show loading while an existing token is being validated
  const [loading, setLoading] = useState(() => Boolean(readStoredToken()));
  const axiosPublic = useAxiosPublic();

  const applySession = (nextToken, rawUser) => {
    const normalized = normalizeUser(rawUser);
    writeStoredSession(nextToken, normalized);
    setToken(nextToken || null);
    setUser(normalized);
    return normalized;
  };

  // Validate stored token on mount and refresh user from backend
  useEffect(() => {
    let active = true;

    const validateSession = async () => {
      const storedToken = readStoredToken();
      if (!storedToken) {
        if (active) {
          clearStoredSession();
          setUser(null);
          setToken(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        const res = await axiosPublic.get("/auth/me", {
          headers: { Authorization: `Bearer ${storedToken}` },
        });
        const rawUser = res?.data?.user || res?.data;
        if (!rawUser || typeof rawUser !== "object") {
          throw new Error("Invalid user response");
        }
        if (!active) return;
        applySession(storedToken, rawUser);
      } catch {
        if (!active) return;
        clearStoredSession();
        setUser(null);
        setToken(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    validateSession();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [axiosPublic]);

  // Clear in-memory auth state when axiosSecure detects a 401
  useEffect(() => {
    const handleAuthLogout = () => {
      clearStoredSession();
      setUser(null);
      setToken(null);
      setLoading(false);
    };
    window.addEventListener("auth:logout", handleAuthLogout);
    return () => window.removeEventListener("auth:logout", handleAuthLogout);
  }, []);

  // Sign in with email and password
  const signIn = async (email, password) => {
    setLoading(true);
    try {
      const res = await axiosPublic.post("/auth/login", { email, password });
      const nextToken = res?.data?.token;
      const rawUser = res?.data?.user;
      if (!nextToken || !rawUser) {
        throw new Error("Invalid login response");
      }
      return applySession(nextToken, rawUser);
    } finally {
      setLoading(false);
    }
  };

  // Register a new account
  const createUser = async (name, email, password, image = "") => {
    setLoading(true);
    try {
      const res = await axiosPublic.post("/auth/register", {
        name,
        email,
        password,
        image,
      });
      const nextToken = res?.data?.token;
      const rawUser = res?.data?.user;
      if (!nextToken || !rawUser) {
        throw new Error("Invalid registration response");
      }
      return applySession(nextToken, rawUser);
    } finally {
      setLoading(false);
    }
  };

  // Update profile (accepts object payload or legacy (name, photo) args)
  const updateUserProfile = async (dataOrName, maybePhoto) => {
    const currentUser = user || readCachedUser();
    if (!currentUser?._id) {
      throw new Error("ব্যবহারকারী লগইন করা নেই।");
    }
    const authToken = token || readStoredToken();
    if (!authToken) {
      throw new Error("প্রোফাইল আপডেটের জন্য লগইন প্রয়োজন।");
    }

    let payload;
    if (dataOrName && typeof dataOrName === "object") {
      const { name, image, phone, address } = dataOrName;
      payload = {};
      if (name !== undefined) payload.name = name;
      if (image !== undefined) payload.image = image;
      if (phone !== undefined) payload.phone = phone;
      if (address !== undefined) payload.address = address;
    } else {
      payload = { name: dataOrName };
      if (maybePhoto !== undefined) payload.image = maybePhoto;
    }

    const res = await axiosPublic.patch(
      `/user/update/${currentUser._id}`,
      payload,
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    const responseUser =
      res?.data?.user && typeof res.data.user === "object"
        ? res.data.user
        : res?.data;
    const isUserDoc =
      responseUser &&
      typeof responseUser === "object" &&
      !Array.isArray(responseUser) &&
      ("_id" in responseUser ||
        "email" in responseUser ||
        "name" in responseUser ||
        "phone" in responseUser ||
        "address" in responseUser);

    const merged = {
      ...currentUser,
      ...payload,
      ...(isUserDoc ? responseUser : {}),
    };
    return applySession(authToken, merged);
  };

  // Change password for the logged-in user
  const changePassword = async (currentPassword, newPassword) => {
    const authToken = token || readStoredToken();
    if (!authToken) {
      throw new Error("পাসওয়ার্ড পরিবর্তনের জন্য লগইন প্রয়োজন।");
    }
    const res = await axiosPublic.patch(
      "/auth/password",
      { currentPassword, newPassword },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    return res.data;
  };

  // Clear local session (no backend call needed for token auth)
  const logOut = async () => {
    clearStoredSession();
    setUser(null);
    setToken(null);
    setLoading(false);
  };

  const authInfo = {
    user,
    token,
    loading,
    signIn,
    createUser,
    logOut,
    updateUserProfile,
    changePassword,
  };

  return (
    <AuthContext.Provider value={authInfo}>{children}</AuthContext.Provider>
  );
};

export default AuthProvider;
