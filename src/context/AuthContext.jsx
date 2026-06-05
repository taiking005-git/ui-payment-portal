import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { read, utils } from "xlsx";
import { getCurrentAdminApi, logoutAdminApi } from "../api/adminApi";
import { isBackendEnabled } from "../api/config";
import { setAuthToken } from "../api/httpClient";
import {
  adminLoginApi,
  uploadVerificationFilesApi,
  verifyIdentityApi,
} from "../api/verificationApi";

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  verificationData: "ui_verification_data",
  verifiedUser: "ui_verified_user",
  adminSession: "ui_admin_session",
  customProducts: "ui_custom_products",
  adminsList: "ui_admins_list",
  currentAdmin: "ui_current_admin",
};

const ADMIN_CREDENTIALS = {
  username: "superadmin",
  password: "admin123",
};

const normalizeKey = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-]/g, "");

const normalizeId = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const getValueByAliases = (row, aliases) => {
  for (const alias of aliases) {
    const found = Object.keys(row).find(
      (key) => normalizeKey(key) === normalizeKey(alias),
    );
    if (found && String(row[found]).trim()) {
      const value = String(row[found]).trim();
      // Debug: uncomment to see which columns are matched
      // console.log(`  Matched "${found}" → "${value}" using alias "${alias}"`);
      return value;
    }
  }
  return "";
};

const parseFiles = async (files) => {
  const students = {};
  const staffs = {};

  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const workbook = read(bytes);

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = utils.sheet_to_json(sheet, { defval: "" });

      // Debug: Log first row headers to help identify column names
      if (rows.length > 0) {
        console.log("=== EXCEL FILE PROCESSING ===");
        console.log("Sheet Name:", sheetName);
        console.log("Total Rows:", rows.length);
        console.log("Excel columns detected:", Object.keys(rows[0]));
        console.log("First row data sample:", rows[0]);
      }

      for (const row of rows) {
        const matric = getValueByAliases(row, [
          "matric",
          "matric_number",
          "matric no",
          "matricno",
          "matric number",
          "student id",
          "studentid",
          "student_id",
        ]);
        const pf = getValueByAliases(row, [
          "pf",
          "pf_number",
          "pf no",
          "pfno",
          "pf number",
          "pfnumber",
          "staff id",
          "staffid",
          "staff_id",
          "pf.number",
          "staff number",
          "employee id",
          "employeeid",
          "employee number",
        ]);
        const name = getValueByAliases(row, [
          "name",
          "full_name",
          "fullname",
          "full name",
          "staff name",
          "student name",
        ]);
        const email = getValueByAliases(row, [
          "email",
          "email_address",
          "e-mail",
          "email address",
          "mail",
        ]);
        const phone = getValueByAliases(row, [
          "phone",
          "phone_number",
          "mobile",
          "tel",
          "phone number",
          "phonenumber",
          "telephone",
          "contact",
        ]);
        const department = getValueByAliases(row, [
          "department",
          "faculty",
          "unit",
          "dept",
        ]);
        const designation = getValueByAliases(row, [
          "designation",
          "title",
          "position",
          "rank",
        ]);

        if (matric) {
          const normalizedMatric = normalizeId(matric);
          students[normalizedMatric] = {
            matricNumber: matric,
            name: name || "Student",
            email: email || "",
            phone: phone || "",
            department: department || "N/A",
          };
          console.log(
            "✅ Added student - Matric:",
            matric,
            "→ Normalized:",
            normalizedMatric,
            "| Name:",
            name,
          );
        }

        if (pf) {
          const normalizedPf = normalizeId(pf);
          staffs[normalizedPf] = {
            pfNumber: pf,
            name: name || "Staff",
            email: email || "",
            phone: phone || "",
            department: department || "N/A",
            designation: designation || "N/A",
          };
          console.log(
            "✅ Added staff - PF:",
            pf,
            "→ Normalized:",
            normalizedPf,
            "| Name:",
            name,
          );
        } else {
          // Log rows that don't have PF numbers for debugging
          const hasOtherData = name || email || phone;
          if (hasOtherData) {
            console.log(
              "⚠️ Row skipped (no PF number found) - Name:",
              name,
              "| Row keys:",
              Object.keys(row).slice(0, 5),
            );
          }
        }
      }
    }
  }

  console.log("=== EXCEL PARSING COMPLETE ===");
  console.log("Total students loaded:", Object.keys(students).length);
  console.log("Total staff loaded:", Object.keys(staffs).length);
  console.log("Sample Student IDs:", Object.keys(students).slice(0, 10));
  console.log("Sample Staff IDs:", Object.keys(staffs).slice(0, 10));

  return { students, staffs };
};

export function AuthProvider({ children }) {
  const [verificationData, setVerificationData] = useState({
    students: {},
    staffs: {},
  });
  const [verifiedUser, setVerifiedUser] = useState(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [customProducts, setCustomProducts] = useState([]);
  const [adminsList, setAdminsList] = useState([
    {
      id: 1,
      username: "superadmin",
      role: "Super Admin",
      permissions: ["all"],
      createdAt: "2026-01-01",
    },
  ]);
  const [currentAdmin, setCurrentAdmin] = useState(null);

  useEffect(() => {
    const rawData = localStorage.getItem(STORAGE_KEYS.verificationData);
    const rawVerifiedUser = localStorage.getItem(STORAGE_KEYS.verifiedUser);
    const rawAdminSession = localStorage.getItem(STORAGE_KEYS.adminSession);
    // const rawCustomProducts = localStorage.getItem(STORAGE_KEYS.customProducts);
    const rawAdminsList = localStorage.getItem(STORAGE_KEYS.adminsList);
    const rawCurrentAdmin = localStorage.getItem(STORAGE_KEYS.currentAdmin);

    // const fetchUserData = async () => {
    //   if (!isBackendEnabled) return;
    //   const response = await verifyIdentityApi();

    //   console.log(response);
    // };

    // if (rawData) {
    //   setVerificationData(JSON.parse(rawData));
    // }

    // if (rawVerifiedUser) {
    //   setVerifiedUser(JSON.parse(rawVerifiedUser));
    // }

    if (rawAdminSession) {
      setIsAdminLoggedIn(rawAdminSession === "1");
    }

    if (rawAdminsList) {
      setAdminsList(JSON.parse(rawAdminsList));
    }

    if (rawCurrentAdmin) {
      setCurrentAdmin(JSON.parse(rawCurrentAdmin));
    }
  }, []);

  useEffect(() => {
    if (!isBackendEnabled || !isAdminLoggedIn) {
      return;
    }

    getCurrentAdminApi().then((admin) => {
      if (!admin) return;
      setCurrentAdmin(admin);
      localStorage.setItem(STORAGE_KEYS.currentAdmin, JSON.stringify(admin));
    });
  }, [isAdminLoggedIn]);

  const uploadVerificationFiles = async (files) => {
    const remoteParsed = await uploadVerificationFilesApi(files);
    const parsed = remoteParsed || (await parseFiles(files));

    setVerificationData(parsed);
    localStorage.setItem(STORAGE_KEYS.verificationData, JSON.stringify(parsed));
    return parsed;
  };

  const verifyIdentity = async (role, idValue) => {
    const remoteIdentity = await verifyIdentityApi(role, idValue);
    if (remoteIdentity) {
      const identity = {
        role,
        id: idValue,
        profile: remoteIdentity.profile || remoteIdentity,
        verifiedAt: new Date().toISOString(),
      };

      setVerifiedUser(identity);
      return identity;
    }

    const normalizedId = normalizeId(idValue);
    console.log("=== VERIFICATION ATTEMPT ===");
    console.log("User Type:", role);
    console.log("ID Entered:", idValue);
    console.log("ID Normalized:", normalizedId);
    console.log(
      "Looking in database:",
      role === "student" ? "students" : "staffs",
    );

    const database =
      role === "student" ? verificationData.students : verificationData.staffs;
    const record = database[normalizedId];

    console.log(
      "Available IDs in database:",
      Object.keys(database).slice(0, 20),
    ); // Show first 20
    console.log("Total records:", Object.keys(database).length);
    console.log("Match found:", record ? "YES ✅" : "NO ❌");

    if (record) {
      console.log("Matched Record:", record);
    } else {
      console.log("❌ No match found. Checking for similar IDs...");
      const similarIds = Object.keys(database).filter(
        (id) => id.includes(normalizedId) || normalizedId.includes(id),
      );
      if (similarIds.length > 0) {
        console.log("Similar IDs found:", similarIds);
      }
    }

    if (!record) {
      return null;
    }

    const identity = {
      role,
      id: idValue,
      profile: record,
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
      setIsAdminLoggedIn(true);
      localStorage.setItem(STORAGE_KEYS.adminSession, "1");
      setCurrentAdmin(remoteAuth.admin);
      localStorage.setItem(
        STORAGE_KEYS.currentAdmin,
        JSON.stringify(remoteAuth.admin),
      );
      return true;
    }

    // Check against stored admins list
    const admin = adminsList.find((a) => a.username === username);

    // For default superadmin
    if (
      username === ADMIN_CREDENTIALS.username &&
      password === ADMIN_CREDENTIALS.password
    ) {
      setIsAdminLoggedIn(true);
      localStorage.setItem(STORAGE_KEYS.adminSession, "1");
      const superAdmin = adminsList.find((a) => a.username === "superadmin");
      setCurrentAdmin(superAdmin);
      localStorage.setItem(
        STORAGE_KEYS.currentAdmin,
        JSON.stringify(superAdmin),
      );
      return true;
    }

    // Check other admins (in real app, passwords would be hashed)
    if (admin && password) {
      setIsAdminLoggedIn(true);
      localStorage.setItem(STORAGE_KEYS.adminSession, "1");
      setCurrentAdmin(admin);
      localStorage.setItem(STORAGE_KEYS.currentAdmin, JSON.stringify(admin));
      return true;
    }

    return false;
  };

  const adminLogout = async () => {
    if (isBackendEnabled) {
      await logoutAdminApi();
    } else {
      setAuthToken(null);
    }
    setIsAdminLoggedIn(false);
    setCurrentAdmin(null);
    localStorage.removeItem(STORAGE_KEYS.adminSession);
    localStorage.removeItem(STORAGE_KEYS.currentAdmin);
  };

  const resetVerificationData = () => {
    setVerificationData({ students: {}, staffs: {} });
    localStorage.removeItem(STORAGE_KEYS.verificationData);
    clearVerifiedUser();
  };

  const saveCustomProducts = (products) => {
    setCustomProducts(products);
    localStorage.setItem(STORAGE_KEYS.customProducts, JSON.stringify(products));
  };

  const saveAdminsList = (admins) => {
    setAdminsList(admins);
    localStorage.setItem(STORAGE_KEYS.adminsList, JSON.stringify(admins));
  };

  const value = useMemo(
    () => ({
      verificationData,
      verifiedUser,
      isAdminLoggedIn,
      customProducts,
      adminsList,
      currentAdmin,
      uploadVerificationFiles,
      verifyIdentity,
      clearVerifiedUser,
      adminLogin,
      adminLogout,
      resetVerificationData,
      saveCustomProducts,
      saveAdminsList,
    }),
    [
      verificationData,
      verifiedUser,
      isAdminLoggedIn,
      customProducts,
      adminsList,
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
