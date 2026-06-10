import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getCurrentAdminApi, logoutAdminApi } from "../api/adminApi";
import { setAuthToken } from "../api/httpClient";
import {
  adminLoginApi,
  uploadVerificationFilesApi,
  verifyIdentityApi,
} from "../api/verificationApi";

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  verifiedUser: "ui_verified_user",
  adminSessionData: "ui_admin_session_data",
  currentAdmin: "ui_current_admin",
};

export function AuthProvider({ children }) {
  const [verifiedUser, setVerifiedUser] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.verifiedUser);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    try {
      const rawSessionData = localStorage.getItem(
        STORAGE_KEYS.adminSessionData,
      );
      if (rawSessionData) {
        const parsed = JSON.parse(rawSessionData);
        if (parsed?.token) {
          // Ensure http client has the token immediately on startup
          setAuthToken(parsed.token);
          return true;
        }
      }
    } catch (err) {
      console.error("Failed to restore admin session during init:", err);
    }
    return false;
  });
  const [currentAdmin, setCurrentAdmin] = useState(() => {
    try {
      const rawSessionData = localStorage.getItem(
        STORAGE_KEYS.adminSessionData,
      );
      if (rawSessionData) {
        const parsed = JSON.parse(rawSessionData);
        return parsed?.admin || null;
      }
    } catch {
      // ignore
    }
    return null;
  });

  useEffect(() => {
    if (!isAdminLoggedIn) {
      return;
    }

    getCurrentAdminApi().then((admin) => {
      if (!admin) return;
      setCurrentAdmin(admin);
      localStorage.setItem(STORAGE_KEYS.currentAdmin, JSON.stringify(admin));
    });
  }, [isAdminLoggedIn]);

  const uploadVerificationFiles = async (files) => {
    return await uploadVerificationFilesApi(files);
  };

  const verifyIdentity = async (role, idValue) => {
    const remoteIdentity = await verifyIdentityApi(role, idValue);
    if (!remoteIdentity) return null;

    const identity = {
      role,
      id: idValue,
      profile: remoteIdentity.profile || remoteIdentity,
      verifiedAt: new Date().toISOString(),
    };

    setVerifiedUser(identity);
    localStorage.setItem(STORAGE_KEYS.verifiedUser, JSON.stringify(identity));
    return identity;
  };

  const clearVerifiedUser = () => {
    setVerifiedUser(null);
    localStorage.removeItem(STORAGE_KEYS.verifiedUser);
  };

  const adminLogin = async (username, password) => {
    const remoteAuth = await adminLoginApi(username, password);
    if (remoteAuth?.token) {
      setAuthToken(remoteAuth.token);
      setIsAdminLoggedIn(true);
      setCurrentAdmin(remoteAuth.admin);
      localStorage.setItem(
        STORAGE_KEYS.currentAdmin,
        JSON.stringify(remoteAuth.admin),
      );
      try {
        localStorage.setItem(
          STORAGE_KEYS.adminSessionData,
          JSON.stringify(remoteAuth),
        );
      } catch (e) {
        console.warn("Could not persist admin session data:", e);
      }
      return remoteAuth;
    }
    return null;
  };

  const adminLogout = async () => {
    await logoutAdminApi();
    setIsAdminLoggedIn(false);
    setCurrentAdmin(null);
    localStorage.removeItem(STORAGE_KEYS.currentAdmin);
    localStorage.removeItem(STORAGE_KEYS.adminSessionData);
  };

  const value = useMemo(
    () => ({
      verifiedUser,
      isAdminLoggedIn,
      currentAdmin,
      uploadVerificationFiles,
      verifyIdentity,
      clearVerifiedUser,
      adminLogin,
      adminLogout,
    }),
    [
      verifiedUser,
      isAdminLoggedIn,
      currentAdmin,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
