import { useEffect, useMemo, useState } from "react";
import Button from "../components/Button";
import { Navigate, useNavigate } from "react-router-dom";
import {
  approveDocumentApi,
  changeAdminPasswordApi,
  confirmPickupApi,
  createAdminApi,
  createPickupPointApi,
  createProductApi,
  deleteAdminApi,
  deletePickupPointApi,
  deleteProductApi,
  listAdminsApi,
  listPickupPointsApi,
  listProductsApi,
  listTransactionsApi,
  setProductAvailabilityApi,
  updateProductApi,
  getVerificationStatsApi,
  downloadVerificationSample,
} from "../api/adminApi";
import { uploadVerificationFilesApi } from "../api/verificationApi";
import { useAuth } from "../context/AuthContext";
import { isSuperAdmin } from "../utils/adminAccess";

const ACCEPTED_VERIFICATION_FILE_TYPES = [".xlsx", ".xls", ".csv"];

function isAcceptedVerificationFile(file) {
  const name = file.name.toLowerCase();
  return ACCEPTED_VERIFICATION_FILE_TYPES.some((extension) =>
    name.endsWith(extension),
  );
}

const getMessageDetails = (message) => {
  const text = message.toLowerCase();

  if (
    text.includes("failed") ||
    text.includes("incorrect") ||
    text.includes("do not match") ||
    text.includes("please fill") ||
    text.includes("invalid")
  ) {
    return {
      tone: "danger",
      title: "Action needed",
      icon: "!",
      actionLabel: "Review",
    };
  }

  if (
    text.includes("managed by the backend") ||
    text.includes("please ensure")
  ) {
    return {
      tone: "warning",
      title: "Please note",
      icon: "i",
      actionLabel: "Got it",
    };
  }

  return {
    tone: "success",
    title: "Completed",
    icon: "✓",
    actionLabel: "Done",
  };
};

function SuperAdminPage() {
  const navigate = useNavigate();
  const { adminLogout, currentAdmin } = useAuth();
  const isCurrentSuperAdmin = isSuperAdmin(currentAdmin);

  const handleLogout = async () => {
    try {
      await adminLogout();
      navigate("/admin/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // State management
  const [activeTab, setActiveTab] = useState("dashboard");
  const [message, setMessage] = useState("");
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [verificationFiles, setVerificationFiles] = useState([]);
  const [uploadInputKey, setUploadInputKey] = useState(0);
  const [uploadSummary, setUploadSummary] = useState(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [allProducts, setAllProducts] = useState([]);

  // Loading states for async operations
  const [loadingStates, setLoadingStates] = useState({
    priceConfirm: false,
    addPickup: false,
    deletePickup: false,
    createAdmin: false,
    deleteAdmin: false,
    changePassword: false,
    availabilityConfirm: false,
    generateReport: false,
    confirmPickup: false,
    approveDocuments: false,
    addProduct: false,
    deleteProduct: false,
    toggleProductAvailability: false,
    updateProductPrice: false,
  });

  const updateLoadingState = (key, value) => {
    setLoadingStates((prev) => ({ ...prev, [key]: value }));
  };
  const messageDetails = getMessageDetails(message);

  // Price management
  const [prices, setPrices] = useState({});
  const [tempPrices, setTempPrices] = useState({ ...prices });
  const [showPriceConfirm, setShowPriceConfirm] = useState(false);

  // Pickup points management
  const [pickupPoints, setPickupPoints] = useState([]);
  const [pickupPointRecords, setPickupPointRecords] = useState([]);
  const [newPickupPoint, setNewPickupPoint] = useState("");

  // Admin user management
  const [newAdmin, setNewAdmin] = useState({
    username: "",
    password: "",
    role: "Admin",
    pickupPoint: "",
  });
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [selectedPermissions, setSelectedPermissions] = useState([]);

  // Available permissions
  const availablePermissions = [
    { id: "upload", label: "Upload Excel Records" },
    { id: "sales", label: "View Sales & Reports" },
    { id: "confirm-pickup", label: "Confirm Pickup" },
    { id: "documents", label: "Review Documents" },
    { id: "add-product", label: "Add New Product" },
    { id: "prices", label: "Set Prices" },
    { id: "availability", label: "Product Availability" },
    { id: "pickup", label: "Pickup Points" },
    { id: "admins", label: "User Management" },
  ];

  // Password change
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  // Sales and reports
  const [salesData, setSalesData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterProductType, setFilterProductType] = useState("all");

  // Document review
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDocumentModal, setShowDocumentModal] = useState(false);

  // Pickup confirmation
  const [showPickupModal, setShowPickupModal] = useState(false);
  const [pickupSearchTerm, setPickupSearchTerm] = useState("");
  const [pickupFilterCategory, setPickupFilterCategory] = useState("all");

  // Product availability
  const [productAvailability, setProductAvailability] = useState({
    studentLanyard: true,
    staffLanyard: true,
    staffIdNew: true,
    staffIdRenewal: true,
  });
  const [tempAvailability, setTempAvailability] = useState({
    ...productAvailability,
  });
  const [showAvailabilityConfirm, setShowAvailabilityConfirm] = useState(false);

  // Add new product
  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    category: "student",
    description: "",
  });

  const [stats, setStats] = useState({ studentCount: 0, staffCount: 0 });
  const [adminsList, setAdminsList] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);

  const studentCount = stats.studentCount;
  const staffCount = stats.staffCount;

  const applyProducts = (products) => {
    setAllProducts(products);
    const bySlug = Object.fromEntries(
      products.map((product) => [product.slug, product]),
    );
    const nextPrices = {
      studentLanyard: bySlug["student-lanyard"]?.price ?? 2500,
      staffLanyard: bySlug["staff-lanyard"]?.price ?? 2500,
      staffIdNew: bySlug["staff-id-new"]?.price ?? 6500,
      staffIdRenewal: bySlug["staff-id-renewal"]?.price ?? 4500,
    };
    const nextAvailability = {
      studentLanyard: bySlug["student-lanyard"]?.available ?? true,
      staffLanyard: bySlug["staff-lanyard"]?.available ?? true,
      staffIdNew: bySlug["staff-id-new"]?.available ?? true,
      staffIdRenewal: bySlug["staff-id-renewal"]?.available ?? true,
    };
    setPrices(nextPrices);
    setTempPrices(nextPrices);
    setProductAvailability(nextAvailability);
    setTempAvailability(nextAvailability);
    setCustomProducts(products.filter((product) => product.isCustom));
  };

  const loadAdminData = async () => {
    try {
      setIsLoadingData(true);
      const [products, points, transactions, admins, verificationStats] =
        await Promise.all([
          listProductsApi(),
          listPickupPointsApi(),
          listTransactionsApi(),
          listAdminsApi(),
          getVerificationStatsApi(),
        ]);

      applyProducts(products);
      setPickupPointRecords(points);
      setPickupPoints(points.map((point) => point.name));
      setSalesData(transactions.filter((s) => s.paymentStatus == "completed"));
      setAdminsList(admins);
      setStats(verificationStats || { studentCount: 0, staffCount: 0 });
    } catch (error) {
      console.error("Failed to load admin data:", error);
      showMessage("Failed to load dashboard data. Please refresh the page.");
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (!isCurrentSuperAdmin) return;
    loadAdminData();
  }, [isCurrentSuperAdmin]);

  // Check if current admin has permission
  const hasPermission = (permission) => {
    if (isCurrentSuperAdmin) return true;
    if (!currentAdmin) return true; // Fallback for superadmin
    const permissions = currentAdmin.permissions ?? [];
    if (permissions.includes("all")) return true;
    return permissions.includes(permission);
  };

  // Get available tabs based on permissions
  const availableTabs = useMemo(() => {
    const tabs = [{ id: "dashboard", label: "Dashboard Overview" }];

    if (hasPermission("upload"))
      tabs.push({ id: "upload", label: "Upload Excel Records" });
    if (hasPermission("sales"))
      tabs.push({ id: "sales", label: "View Sales & Reports" });
    if (hasPermission("confirm-pickup"))
      tabs.push({ id: "confirm-pickup", label: "Confirm Pickup" });
    if (hasPermission("documents"))
      tabs.push({ id: "documents", label: "Review Documents" });
    if (hasPermission("add-product"))
      tabs.push({ id: "add-product", label: "Add New Product" });
    if (hasPermission("prices"))
      tabs.push({ id: "prices", label: "Set Prices" });
    if (hasPermission("availability"))
      tabs.push({ id: "availability", label: "Product Availability" });
    if (hasPermission("pickup"))
      tabs.push({ id: "pickup", label: "Pickup Points" });
    if (hasPermission("admins"))
      tabs.push({ id: "admins", label: "User Management" });

    return tabs;
  }, [currentAdmin]);

  // Filtered sales for the Sales tab
  const filteredSales = useMemo(() => {
    return salesData.filter((sale) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        !term ||
        sale.name?.toLowerCase().includes(term) ||
        sale.idNumber?.toLowerCase().includes(term) ||
        sale.phone?.toLowerCase().includes(term) ||
        sale.email?.toLowerCase().includes(term);
      const matchesCategory =
        filterCategory === "all" || sale.category === filterCategory;
      const matchesType =
        filterProductType === "all" || sale.productType === filterProductType;
      return matchesSearch && matchesCategory && matchesType;
    });
  }, [salesData, searchTerm, filterCategory, filterProductType]);

  // Filtered sales for the Confirm Pickup tab (only unconfirmed)
  const filteredPickupSales = useMemo(() => {
    return salesData.filter((sale) => {
      if (sale.pickupConfirmed) return false;
      const term = pickupSearchTerm.toLowerCase();
      const matchesSearch =
        !term ||
        sale.name?.toLowerCase().includes(term) ||
        sale.idNumber?.toLowerCase().includes(term) ||
        sale.phone?.toLowerCase().includes(term) ||
        sale.email?.toLowerCase().includes(term);
      const matchesCategory =
        pickupFilterCategory === "all" ||
        sale.category === pickupFilterCategory;
      sale.paymentStatus;
      return matchesSearch && matchesCategory;
    });
  }, [salesData, pickupSearchTerm, pickupFilterCategory]);

  // Toggle a permission in the new-admin form
  const handleTogglePermission = (permId) => {
    setSelectedPermissions((prev) =>
      prev.includes(permId)
        ? prev.filter((p) => p !== permId)
        : [...prev, permId],
    );
  };

  // Generate and download a CSV sales report
  const handleGenerateReport = async () => {
    try {
      updateLoadingState("generateReport", true);
      const token = localStorage.getItem("ui_admin_token");
      const qs = new URLSearchParams({ format: "csv" });
      if (filterCategory !== "all") qs.set("category", filterCategory);
      if (filterProductType !== "all")
        qs.set(
          "productType",
          filterProductType === "card" ? "id_card" : filterProductType,
        );
      const url = `${(import.meta.env.VITE_API_BASE_URL || "").trim()}/admin/reports/sales?${qs.toString()}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "text/csv,application/json",
        },
      });
      if (!response.ok) {
        showMessage("Failed to generate report. Please try again.");
        return;
      }
      const blob = await response.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "sales-report.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error(error);
      showMessage("Report generation failed. Please try again.");
    } finally {
      updateLoadingState("generateReport", false);
    }
  };

  // Clear verification records (no-op with info message — backend manages records)
  const resetVerificationData = () => {
    showMessage(
      "Verification records are managed by the backend. Upload new files to replace existing records.",
    );
  };

  // Helper function to show message modal
  const showMessage = (msg) => {
    setMessage(msg);
    setShowMessageModal(true);
  };

  const closeMessageModal = () => {
    setShowMessageModal(false);
  };

  useEffect(() => {
    if (!showMessageModal) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMessageModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showMessageModal]);

  const handleVerificationFileSelection = (event) => {
    setMessage("");
    setUploadSummary(null);
    const files = Array.from(event.target.files ?? []);

    if (!files.length) {
      setVerificationFiles([]);
      return;
    }

    const invalidFiles = files.filter(
      (file) => !isAcceptedVerificationFile(file),
    );

    if (invalidFiles.length) {
      setVerificationFiles([]);
      setUploadInputKey((key) => key + 1);
      event.target.value = "";
      showMessage(
        `Please select only .xlsx, .xls, or .csv files. Invalid file(s): ${invalidFiles
          .map((file) => file.name)
          .join(", ")}`,
      );
      return;
    }

    setVerificationFiles(files);
  };

  //Template Download
  const handleTemplateDownload = async () => {
    setMessage("");
    setIsUploading(true);
    try {
      const success = await downloadVerificationSample();
      if (!success) {
        showMessage("Template download failed.");
      } else {
        showMessage("Template downloaded successfully!");
      }
    } catch {
      showMessage("Template download failed.");
    } finally {
      setIsUploading(false);
    }
  };

  // File upload handler
  const handleUpload = async () => {
    setMessage("");
    setUploadSummary(null);

    if (!verificationFiles.length) {
      showMessage("Please select at least one Excel or CSV file to upload.");
      return;
    }

    setIsUploading(true);
    try {
      const parsed = await uploadVerificationFilesApi(verificationFiles);
      if (!parsed) {
        showMessage(
          "Upload failed. The server could not process the file(s). Please check the format and try again.",
        );
        return;
      }

      // Refresh verification stats after a successful upload
      const updatedStats = await getVerificationStatsApi();
      setStats(updatedStats || { studentCount: 0, staffCount: 0 });
      setVerificationFiles([]);
      setUploadInputKey((key) => key + 1);
      setUploadSummary(parsed);
      showMessage(
        "Verification records uploaded successfully! The backend has processed the files.",
      );
    } catch {
      showMessage(
        "Upload failed. Please ensure files are valid .xlsx/.xls/.csv documents.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  // Price management handlers
  const handlePriceConfirm = async () => {
    try {
      updateLoadingState("priceConfirm", true);
      const priceUpdates = [
        ["student-lanyard", tempPrices.studentLanyard],
        ["staff-lanyard", tempPrices.staffLanyard],
        ["staff-id-new", tempPrices.staffIdNew],
        ["staff-id-renewal", tempPrices.staffIdRenewal],
      ];
      await Promise.all(
        priceUpdates.map(([slug, price]) => {
          const product = allProducts.find((item) => item.slug === slug);
          return product
            ? updateProductApi(product.id, { price: Number(price) })
            : Promise.resolve(null);
        }),
      );
      applyProducts(await listProductsApi());
      setShowPriceConfirm(false);
      showMessage("Prices updated successfully!");
    } catch (error) {
      console.error(error);
      showMessage("Failed to update prices. Please try again.");
    } finally {
      updateLoadingState("priceConfirm", false);
    }
  };

  const handlePriceCancel = () => {
    setTempPrices({ ...prices });
    setShowPriceConfirm(false);
  };

  // Pickup point handlers
  const handleAddPickupPoint = async () => {
    if (
      newPickupPoint.trim() &&
      !pickupPoints.includes(newPickupPoint.trim())
    ) {
      try {
        updateLoadingState("addPickup", true);
        await createPickupPointApi(newPickupPoint.trim());
        const points = await listPickupPointsApi();
        setPickupPointRecords(points);
        setPickupPoints(points.map((point) => point.name));
        setNewPickupPoint("");
        showMessage("Pickup point added successfully!");
      } catch (error) {
        console.error(error);
        showMessage("Failed to add pickup point. Please try again.");
      } finally {
        updateLoadingState("addPickup", false);
      }
    }
  };

  const handleDeletePickupPoint = async (point) => {
    try {
      updateLoadingState("deletePickup", true);
      const record = pickupPointRecords.find((item) => item.name === point);
      if (record) {
        await deletePickupPointApi(record.id);
        const points = await listPickupPointsApi();
        setPickupPointRecords(points);
        setPickupPoints(points.map((item) => item.name));
      }
      showMessage("Pickup point deleted successfully!");
    } catch (error) {
      console.error(error);
      showMessage("Failed to delete pickup point. Please try again.");
    } finally {
      updateLoadingState("deletePickup", false);
    }
  };

  // Admin management handlers
  const handleCreateAdmin = async () => {
    if (
      newAdmin.username &&
      newAdmin.password &&
      newAdmin.pickupPoint &&
      selectedPermissions.length > 0
    ) {
      try {
        updateLoadingState("createAdmin", true);
        const created = await createAdminApi({
          username: newAdmin.username,
          password: newAdmin.password,
          role: newAdmin.role,
          pickupPoint: newAdmin.pickupPoint,
          pickup_point: newAdmin.pickupPoint,
          location: newAdmin.pickupPoint,
          permissions: selectedPermissions,
        });
        if (!created) {
          showMessage(
            "Admin creation failed. Check password length and permissions.",
          );
          return;
        }
        setAdminsList(await listAdminsApi());
        setNewAdmin({
          username: "",
          password: "",
          role: "Admin",
          pickupPoint: "",
        });
        setSelectedPermissions([]);
        setShowAdminForm(false);
        showMessage("Admin created successfully with selected permissions!");
      } catch (error) {
        console.error(error);
        showMessage("Failed to create admin. Please try again.");
      } finally {
        updateLoadingState("createAdmin", false);
      }
    } else {
      showMessage(
        "Please fill in username, password, pickup location and select at least one permission!",
      );
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    if (window.confirm("Are you sure you want to delete this admin?")) {
      try {
        updateLoadingState("deleteAdmin", true);
        await deleteAdminApi(adminId);
        setAdminsList(await listAdminsApi());
        showMessage("Admin deleted successfully!");
      } catch (error) {
        console.error(error);
        showMessage("Failed to delete admin. Please try again.");
      } finally {
        updateLoadingState("deleteAdmin", false);
      }
    }
  };

  // Password change handler
  const handleChangePassword = async () => {
    if (passwordForm.new === passwordForm.confirm && passwordForm.current) {
      try {
        updateLoadingState("changePassword", true);
        const changed = await changeAdminPasswordApi(
          passwordForm.current,
          passwordForm.new,
        );
        if (!changed) {
          showMessage(
            "Current password is incorrect or the new password is too short.",
          );
          return;
        }
        setShowPasswordForm(false);
        setPasswordForm({ current: "", new: "", confirm: "" });
        showMessage("Password changed successfully!");
      } catch (error) {
        console.error(error);
        showMessage("Failed to change password. Please try again.");
      } finally {
        updateLoadingState("changePassword", false);
      }
    } else {
      showMessage("Passwords do not match or current password is incorrect!");
    }
  };

  // Product availability handlers
  const handleAvailabilityConfirm = async () => {
    try {
      updateLoadingState("availabilityConfirm", true);
      const availabilityUpdates = [
        ["student-lanyard", tempAvailability.studentLanyard],
        ["staff-lanyard", tempAvailability.staffLanyard],
        ["staff-id-new", tempAvailability.staffIdNew],
        ["staff-id-renewal", tempAvailability.staffIdRenewal],
      ];
      await Promise.all(
        availabilityUpdates.map(([slug, available]) => {
          const product = allProducts.find((item) => item.slug === slug);
          return product
            ? setProductAvailabilityApi(product.id, available)
            : Promise.resolve(null);
        }),
      );
      applyProducts(await listProductsApi());
      setShowAvailabilityConfirm(false);
      showMessage("Product availability updated successfully!");
    } catch (error) {
      console.error(error);
      showMessage("Failed to update product availability. Please try again.");
    } finally {
      updateLoadingState("availabilityConfirm", false);
    }
  };

  const handleAvailabilityCancel = () => {
    setTempAvailability({ ...productAvailability });
    setShowAvailabilityConfirm(false);
  };

  // Add new product handlers
  const handleAddProduct = async () => {
    if (
      newProduct.name.trim() &&
      newProduct.price &&
      Number(newProduct.price) > 0
    ) {
      try {
        updateLoadingState("addProduct", true);
        const created = await createProductApi({
          name: newProduct.name.trim(),
          price: Number(newProduct.price),
          category: newProduct.category,
          description: newProduct.description.trim(),
          productType: "custom",
          available: true,
        });
        if (!created) {
          showMessage(
            "Product creation failed. Please check the product details.",
          );
          return;
        }
        applyProducts(await listProductsApi());
        setNewProduct({
          name: "",
          price: "",
          category: "student",
          description: "",
        });
        showMessage("Product added successfully!");
      } catch (error) {
        console.error(error);
        showMessage("Failed to add product. Please try again.");
      } finally {
        updateLoadingState("addProduct", false);
      }
    } else {
      showMessage("Please fill in product name and valid price!");
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      try {
        updateLoadingState("deleteProduct", true);
        await deleteProductApi(productId);
        applyProducts(await listProductsApi());
        showMessage("Product deleted successfully!");
      } catch (error) {
        console.error(error);
        showMessage("Failed to delete product. Please try again.");
      } finally {
        updateLoadingState("deleteProduct", false);
      }
    }
  };

  const handleToggleProductAvailability = async (productId) => {
    try {
      updateLoadingState("toggleProductAvailability", true);
      const product = allProducts.find((p) => p.id === productId);
      if (product) {
        await setProductAvailabilityApi(productId, !product.available);
        applyProducts(await listProductsApi());
      }
    } catch (error) {
      console.error(error);
      showMessage("Failed to toggle product availability. Please try again.");
    } finally {
      updateLoadingState("toggleProductAvailability", false);
    }
  };

  const handleUpdateProductPrice = async (productId, newPrice) => {
    try {
      updateLoadingState("updateProductPrice", true);
      await updateProductApi(productId, { price: Number(newPrice) });
      applyProducts(await listProductsApi());
    } catch (error) {
      console.error(error);
      showMessage("Failed to update product price. Please try again.");
    } finally {
      updateLoadingState("updateProductPrice", false);
    }
  };

  // Pickup confirmation handler
  const handleConfirmPickup = async (saleId) => {
    try {
      updateLoadingState("confirmPickup", true);
      const updated = await confirmPickupApi(saleId);
      if (!updated) {
        showMessage("Failed to confirm pickup. Please try again.");
        return;
      }
      setSalesData((sales) =>
        sales.map((sale) => (sale.id === saleId ? updated : sale)),
      );
      setShowPickupModal(false);
      setSelectedUser(null);
      showMessage("Pickup confirmed successfully!");
    } catch (error) {
      console.error(error);
      showMessage("Failed to confirm pickup. Please try again.");
    } finally {
      updateLoadingState("confirmPickup", false);
    }
  };

  // Document review handlers
  const handleViewDocuments = (sale) => {
    setSelectedUser(sale);
    setShowDocumentModal(true);
  };

  const handleApproveDocuments = async (saleId) => {
    try {
      updateLoadingState("approveDocuments", true);
      const approved = await approveDocumentApi(saleId);
      if (!approved) {
        showMessage("Failed to approve documents. Please try again.");
        return;
      }
      setSalesData((sales) =>
        sales.map((sale) =>
          sale.id === saleId ? { ...sale, documentsApproved: true } : sale,
        ),
      );
      showMessage("Documents approved successfully!");
    } catch (error) {
      console.error(error);
      showMessage("Failed to approve documents. Please try again.");
    } finally {
      updateLoadingState("approveDocuments", false);
    }
  };

  if (!currentAdmin) {
    return (
      <article className="panel single-panel">
        <p className="eyebrow">Checking access</p>
        <h2>Loading admin profile</h2>
        <p>Please wait while we verify your dashboard access.</p>
      </article>
    );
  }

  if (!isCurrentSuperAdmin) {
    return <Navigate to="/admin/pickups" replace />;
  }

  return (
    <div className="admin-dashboard-layout">
      <aside className="admin-sidebar">
        <div className="brand">
          <div className="brand-mark">UI</div>
          <div className="brand-copy">
            <strong> Admin</strong>
            <small className="admin-eyebrow">Control Panel</small>
          </div>
        </div>

        <nav className="admin-sidebar-menu">
          {availableTabs.map((tab) => (
            <Button
              key={tab.id}
              variant="secondary"
              className={`admin-menu-item ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </nav>

        <Button
          variant="secondary"
          className="ghost-action"
          type="button"
          onClick={() => setShowPasswordForm(true)}
          disabled={isLoadingData}
        >
          Change Password
        </Button>
        <Button
          variant="secondary"
          className="ghost-action"
          type="button"
          onClick={handleLogout}
        >
          Logout
        </Button>
      </aside>

      <main className="admin-dashboard-content">
        {/* Loading overlay for initial data fetch */}
        {isLoadingData && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(255, 255, 255, 0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
            }}
          >
            <div style={{ textAlign: "center" }}>
              <p style={{ fontSize: "16px", color: "var(--muted)" }}>
                Loading dashboard data…
              </p>
            </div>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <article className="panel">
            <p className="eyebrow">Admin Dashboard</p>
            <h2>Operations Overview</h2>
            <p>Welcome to the UI Identity Products Portal Admin Dashboard</p>

            <div className="dashboard-metrics-grid">
              <Button
                type="button"
                variant="secondary"
                className="metric-card"
                onClick={() => setActiveTab("sales")}
              >
                <span>Total Sales</span>
                <strong>
                  {new Intl.NumberFormat("en-NG", {
                    style: "currency",
                    currency: "NGN",
                    maximumFractionDigits: 0,
                  }).format(
                    salesData.reduce((sum, sale) => sum + sale.amount, 0),
                  )}
                </strong>
                <small>Click to view sales report</small>
              </Button>

              <Button
                type="button"
                variant="secondary"
                className="metric-card"
                onClick={() => setActiveTab("confirm-pickup")}
              >
                <span>Pending Pickups</span>
                <strong>
                  {salesData.filter((s) => !s.pickupConfirmed).length}
                </strong>
                <small>Click to confirm pickups</small>
              </Button>

              <Button
                type="button"
                variant="secondary"
                className="metric-card"
                onClick={() => setActiveTab("documents")}
              >
                <span>Pending Documents</span>
                <strong>
                  {salesData.filter((s) => !s.documentsApproved).length}
                </strong>
                <small>Click to review documents</small>
              </Button>

              <Button
                type="button"
                variant="secondary"
                className="metric-card"
                onClick={() => setActiveTab("upload")}
              >
                <span>Verified Records</span>
                <strong>{studentCount + staffCount}</strong>
                <small>Click to upload more records</small>
              </Button>
            </div>

            <div style={{ marginTop: "24px" }}>
              <h3>System Statistics</h3>
              <div className="metrics-row">
                <span>
                  <strong>{studentCount}</strong>
                  Students Verified
                </span>
                <span>
                  <strong>{staffCount}</strong>
                  Staff Verified
                </span>
              </div>
              <div className="metrics-row" style={{ marginTop: "12px" }}>
                <span>
                  <strong>{salesData.length}</strong>
                  Total Orders
                </span>
                <span>
                  <strong>{adminsList.length}</strong>
                  Admin Users
                </span>
              </div>
            </div>
          </article>
        )}

        {/* Upload Excel Tab */}
        {activeTab === "upload" && (
          <article className="panel">
            <p className="eyebrow">Verification Records</p>
            <h2>Upload Excel Documents</h2>
            <p>
              Upload one or more Excel files (.xlsx, .xls, .csv) containing
              student matric numbers and staff PF numbers. Users are verified
              against this data before they can access purchase pages.
            </p>
            <label>
              Select Excel or CSV files
              <input
                key={uploadInputKey}
                type="file"
                accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                multiple
                onChange={handleVerificationFileSelection}
                disabled={isUploading}
              />
            </label>

            {verificationFiles.length > 0 && (
              <div className="upload-preview">
                <strong>Selected file(s)</strong>
                <ul>
                  {verificationFiles.map((file) => (
                    <li key={`${file.name}-${file.lastModified}`}>
                      {file.name} ({Math.ceil(file.size / 1024)} KB)
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="inline-actions" style={{ marginTop: "12px" }}>
              <Button
                variant="primary"
                className="primary-action compact"
                type="button"
                onClick={handleUpload}
                disabled={isUploading || verificationFiles.length === 0}
              >
                {isUploading ? "Uploading..." : "Upload Records"}
              </Button>
              <Button
                variant="primary"
                className="primary-action compact"
                type="button"
                onClick={handleTemplateDownload}
                disabled={isUploading}
              >
                {isUploading ? "Downloading..." : "Download Template"}
              </Button>
              <Button
                variant="secondary"
                className="secondary-action compact"
                type="button"
                onClick={() => {
                  setVerificationFiles([]);
                  setUploadSummary(null);
                  setUploadInputKey((key) => key + 1);
                }}
                disabled={isUploading || verificationFiles.length === 0}
              >
                Clear Selection
              </Button>
            </div>

            {isUploading && <p className="helper">Processing file(s)...</p>}
            {uploadSummary && (
              <p className="form-success">
                Upload complete. Verification records have been refreshed.
              </p>
            )}

            <div style={{ marginTop: "24px" }}>
              <h3>Loaded Records</h3>
              <div className="metrics-row">
                <span>
                  <strong>{studentCount}</strong>
                  Students
                </span>
                <span>
                  <strong>{staffCount}</strong>
                  Staff
                </span>
              </div>
              <Button
                variant="secondary"
                className="secondary-action compact"
                type="button"
                onClick={resetVerificationData}
              >
                Clear uploaded records
              </Button>
            </div>
          </article>
        )}

        {/* Prices Tab */}
        {activeTab === "prices" && (
          <article className="panel">
            <h2>Set/Update Prices</h2>
            <p>Configure pricing for all products</p>

            <div className="stack-form">
              <h3>Default Products</h3>
              <label>
                Student Lanyard Price (NGN)
                <input
                  type="number"
                  value={tempPrices.studentLanyard}
                  onChange={(e) =>
                    setTempPrices({
                      ...tempPrices,
                      studentLanyard: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Staff Lanyard Price (NGN)
                <input
                  type="number"
                  value={tempPrices.staffLanyard}
                  onChange={(e) =>
                    setTempPrices({
                      ...tempPrices,
                      staffLanyard: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Staff ID Card (New) Price (NGN)
                <input
                  type="number"
                  value={tempPrices.staffIdNew}
                  onChange={(e) =>
                    setTempPrices({
                      ...tempPrices,
                      staffIdNew: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Staff ID Card (Renewal) Price (NGN)
                <input
                  type="number"
                  value={tempPrices.staffIdRenewal}
                  onChange={(e) =>
                    setTempPrices({
                      ...tempPrices,
                      staffIdRenewal: Number(e.target.value),
                    })
                  }
                />
              </label>

              <Button
                variant="primary"
                className="primary-action"
                type="button"
                onClick={() => setShowPriceConfirm(true)}
                disabled={loadingStates.priceConfirm}
              >
                {loadingStates.priceConfirm ? "Saving…" : "Save Default Prices"}
              </Button>
            </div>

            {customProducts.length > 0 && (
              <div style={{ marginTop: "32px" }}>
                <h3>Custom Products</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Product Name</th>
                        <th>Current Price (NGN)</th>
                        <th>Category</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customProducts.map((product) => (
                        <tr key={product.id}>
                          <td>{product.name}</td>
                          <td>
                            <input
                              type="number"
                              defaultValue={product.price}
                              id={`custom-price-${product.id}`}
                              style={{ width: "120px", minHeight: "36px" }}
                            />
                          </td>
                          <td style={{ textTransform: "capitalize" }}>
                            {product.category}
                          </td>
                          <td>
                            <Button
                              variant="secondary"
                              className="secondary-action compact"
                              type="button"
                              onClick={() => {
                                const input = document.getElementById(
                                  `custom-price-${product.id}`,
                                );
                                if (input)
                                  handleUpdateProductPrice(
                                    product.id,
                                    input.value,
                                  );
                              }}
                              disabled={loadingStates.updateProductPrice}
                            >
                              {loadingStates.updateProductPrice
                                ? "Updating…"
                                : "Update"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </article>
        )}

        {/* Pickup Points Tab */}
        {activeTab === "pickup" && (
          <article className="panel">
            <h2>Manage Pickup Points</h2>
            <p>Add or remove pickup locations</p>

            <div className="stack-form">
              <label>
                Add New Pickup Point
                <input
                  type="text"
                  value={newPickupPoint}
                  onChange={(e) => setNewPickupPoint(e.target.value)}
                  placeholder="Enter pickup point name"
                />
              </label>
              <Button
                variant="primary"
                className="primary-action"
                type="button"
                onClick={handleAddPickupPoint}
                disabled={loadingStates.addPickup}
              >
                {loadingStates.addPickup ? "Adding…" : "Add Pickup Point"}
              </Button>
            </div>

            <div style={{ marginTop: "24px" }}>
              <h3>Current Pickup Points</h3>
              <ul style={{ listStyle: "none", padding: 0 }}>
                {pickupPoints.map((point) => (
                  <li
                    key={point}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px",
                      marginBottom: "8px",
                      borderRadius: "10px",
                      background: "#f6f8fc",
                      border: "1px solid #d7dfeb",
                    }}
                  >
                    <span>{point}</span>
                    <Button
                      variant="secondary"
                      className="ghost-action compact"
                      type="button"
                      onClick={() => handleDeletePickupPoint(point)}
                      disabled={loadingStates.deletePickup}
                      style={{ minHeight: "32px", color: "#b42318" }}
                    >
                      {loadingStates.deletePickup ? "Deleting…" : "Delete"}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        )}

        {/* Admin Management Tab */}
        {activeTab === "admins" && (
          <article className="panel">
            <h2>User Management</h2>
            <p>Create and manage admin users with specific permissions</p>

            <Button
              variant="primary"
              className="primary-action"
              type="button"
              onClick={() => setShowAdminForm(!showAdminForm)}
              style={{ marginBottom: "16px" }}
            >
              {showAdminForm ? "Cancel" : "Create New Admin"}
            </Button>

            {showAdminForm && (
              <div
                className="stack-form"
                style={{
                  marginBottom: "24px",
                  padding: "16px",
                  background: "#f6f8fc",
                  borderRadius: "10px",
                }}
              >
                <label>
                  Username
                  <input
                    type="text"
                    value={newAdmin.username}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, username: e.target.value })
                    }
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    value={newAdmin.password}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, password: e.target.value })
                    }
                  />
                </label>
                <label>
                  Role
                  <select
                    value={newAdmin.role}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, role: e.target.value })
                    }
                  >
                    <option>Admin</option>
                  </select>
                </label>
                <label>
                  Assigned Pickup Location
                  <select
                    value={newAdmin.pickupPoint}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, pickupPoint: e.target.value })
                    }
                  >
                    <option value="">Select pickup location</option>
                    {pickupPoints.map((point) => (
                      <option key={point} value={point}>
                        {point}
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ marginTop: "16px" }}>
                  <h4 style={{ margin: "0 0 12px 0" }}>Select Permissions:</h4>
                  <div style={{ display: "grid", gap: "8px" }}>
                    {availablePermissions.map((perm) => (
                      <label
                        key={perm.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedPermissions.includes(perm.id)}
                          onChange={() => handleTogglePermission(perm.id)}
                          style={{
                            width: "auto",
                            minHeight: "auto",
                            cursor: "pointer",
                          }}
                        />
                        <span>{perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <Button
                  variant="primary"
                  className="primary-action"
                  type="button"
                  onClick={handleCreateAdmin}
                  disabled={loadingStates.createAdmin}
                  style={{ marginTop: "16px" }}
                >
                  {loadingStates.createAdmin ? "Creating…" : "Create Admin"}
                </Button>
              </div>
            )}

            <h3>Current Admins</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Permissions</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminsList.map((admin) => (
                    <tr key={admin.id}>
                      <td>{admin.username}</td>
                      <td>{admin.role}</td>
                      <td>
                        {admin.permissions.includes("all") ? (
                          <span
                            style={{ color: "var(--ui-blue)", fontWeight: 700 }}
                          >
                            All Permissions
                          </span>
                        ) : (
                          <span style={{ fontSize: "0.85rem" }}>
                            {admin.permissions.length} permission(s)
                          </span>
                        )}
                      </td>
                      <td>{admin.createdAt}</td>
                      <td>
                        {admin.username !== "superadmin" && (
                          <Button
                            variant="secondary"
                            className="ghost-action compact"
                            type="button"
                            onClick={() => handleDeleteAdmin(admin.id)}
                            disabled={loadingStates.deleteAdmin}
                            style={{ color: "#b42318" }}
                          >
                            {loadingStates.deleteAdmin ? "Deleting…" : "Delete"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        )}

        {/* Sales and Reports Tab */}
        {activeTab === "sales" && (
          <article className="panel">
            <h2>Sales & Reports</h2>
            <p>View all transactions and generate reports</p>

            <div style={{ display: "grid", gap: "12px", marginBottom: "16px" }}>
              <input
                type="text"
                placeholder="Search by name, ID, phone, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "12px",
                }}
              >
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  <option value="student">Student</option>
                  <option value="staff">Staff</option>
                </select>

                <select
                  value={filterProductType}
                  onChange={(e) => setFilterProductType(e.target.value)}
                >
                  <option value="all">All Products</option>
                  <option value="lanyard">Lanyard</option>
                  <option value="card">ID Card</option>
                </select>

                <button
                  className="primary-action"
                  type="button"
                  onClick={handleGenerateReport}
                  disabled={loadingStates.generateReport}
                >
                  {loadingStates.generateReport
                    ? "Generating…"
                    : "Generate Report"}
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>ID Number</th>
                    <th>Phone</th>
                    <th>Category</th>
                    <th>Product</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.map((sale) => (
                    <tr key={sale.id}>
                      <td>{sale.name}</td>
                      <td>{sale.idNumber}</td>
                      <td>{sale.phone}</td>
                      <td style={{ textTransform: "capitalize" }}>
                        {sale.category}
                      </td>
                      <td style={{ textTransform: "capitalize" }}>
                        {sale.productType}
                      </td>
                      <td>₦{sale.amount.toLocaleString()}</td>
                      <td>{sale.purchaseDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        )}

        {/* Confirm Pickup Tab */}
        {activeTab === "confirm-pickup" && (
          <article className="panel">
            <h2>Confirm Pickup</h2>
            <p>Search and confirm user pickups</p>

            <div style={{ display: "grid", gap: "12px", marginBottom: "16px" }}>
              <input
                type="text"
                placeholder="Search by name, ID, phone, or email..."
                value={pickupSearchTerm}
                onChange={(e) => setPickupSearchTerm(e.target.value)}
              />

              <select
                value={pickupFilterCategory}
                onChange={(e) => setPickupFilterCategory(e.target.value)}
              >
                <option value="all">All Categories</option>
                <option value="student">Student</option>
                <option value="staff">Staff</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>ID Number</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Category</th>
                    <th>Payment Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPickupSales.map((sale) => (
                    <tr key={sale.id}>
                      <td>{sale.name}</td>
                      <td>{sale.idNumber}</td>
                      <td>{sale.phone}</td>
                      <td>{sale.email}</td>
                      <td style={{ textTransform: "capitalize" }}>
                        {sale.category}
                      </td>
                      <td>{sale.paymentStatus}</td>
                      <td>
                        <button
                          className="secondary-action compact"
                          type="button"
                          onClick={() => {
                            setSelectedUser(sale);
                            setShowPickupModal(true);
                          }}
                          disabled={loadingStates.confirmPickup}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        )}

        {/* Review Documents Tab */}
        {activeTab === "documents" && (
          <article className="panel">
            <h2>Review Uploaded Documents</h2>
            <p>View and approve user documents</p>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>ID Number</th>
                    <th>Category</th>
                    <th>Documents</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {salesData.map((sale) => (
                    <tr key={sale.id}>
                      <td>{sale.name}</td>
                      <td>{sale.idNumber}</td>
                      <td style={{ textTransform: "capitalize" }}>
                        {sale.category}
                      </td>
                      <td>{sale.documents?.length || 0} file(s)</td>
                      <td>
                        {sale.documentsApproved ? (
                          <span className="status-pill approved">Approved</span>
                        ) : (
                          <span
                            className="status-pill"
                            style={{ background: "#fff3cd", color: "#856404" }}
                          >
                            Pending
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            className="secondary-action compact"
                            type="button"
                            onClick={() => handleViewDocuments(sale)}
                          >
                            View
                          </button>
                          {!sale.documentsApproved && (
                            <button
                              className="primary-action compact"
                              type="button"
                              onClick={() => handleApproveDocuments(sale.id)}
                              disabled={loadingStates.approveDocuments}
                            >
                              {loadingStates.approveDocuments
                                ? "Approving…"
                                : "Approve"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        )}

        {/* Add New Product Tab */}
        {activeTab === "add-product" && (
          <article className="panel">
            <h2>Add New Product for Sale</h2>
            <p>
              Create new products like books, merchandise, or other items for
              sale
            </p>

            <div
              className="stack-form"
              style={{
                marginBottom: "24px",
                padding: "16px",
                background: "#f6f8fc",
                borderRadius: "10px",
              }}
            >
              <label>
                Product Name
                <input
                  type="text"
                  value={newProduct.name}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, name: e.target.value })
                  }
                  placeholder="e.g., UI Textbook, T-Shirt, Mug"
                />
              </label>

              <label>
                Price (NGN)
                <input
                  type="number"
                  value={newProduct.price}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, price: e.target.value })
                  }
                  placeholder="e.g., 5000"
                />
              </label>

              <label>
                Category
                <select
                  value={newProduct.category}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, category: e.target.value })
                  }
                >
                  <option value="student">Student</option>
                  <option value="staff">Staff</option>
                  <option value="both">Both Student & Staff</option>
                </select>
              </label>

              <label>
                Description (Optional)
                <input
                  type="text"
                  value={newProduct.description}
                  onChange={(e) =>
                    setNewProduct({
                      ...newProduct,
                      description: e.target.value,
                    })
                  }
                  placeholder="Brief description of the product"
                />
              </label>

              <button
                className="primary-action"
                type="button"
                onClick={handleAddProduct}
                disabled={loadingStates.addProduct}
              >
                {loadingStates.addProduct ? "Adding…" : "Add Product"}
              </button>
            </div>

            <h3>Custom Products</h3>
            {customProducts.length === 0 ? (
              <p style={{ color: "var(--muted)", marginTop: "12px" }}>
                No custom products added yet.
              </p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Price</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customProducts.map((product) => (
                      <tr key={product.id}>
                        <td>{product.name}</td>
                        <td>₦{product.price.toLocaleString()}</td>
                        <td style={{ textTransform: "capitalize" }}>
                          {product.category}
                        </td>
                        <td>{product.description || "—"}</td>
                        <td>
                          <button
                            className="ghost-action compact"
                            type="button"
                            onClick={() =>
                              handleToggleProductAvailability(product.id)
                            }
                            disabled={loadingStates.toggleProductAvailability}
                            style={{
                              color: product.available ? "#0c6a45" : "#856404",
                              background: product.available
                                ? "#d7ffe8"
                                : "#fff3cd",
                              border: "none",
                            }}
                          >
                            {loadingStates.toggleProductAvailability
                              ? "Updating…"
                              : product.available
                                ? "Available"
                                : "Unavailable"}
                          </button>
                        </td>
                        <td>{product.createdAt}</td>
                        <td>
                          <button
                            className="ghost-action compact"
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            disabled={loadingStates.deleteProduct}
                            style={{ color: "#b42318" }}
                          >
                            {loadingStates.deleteProduct
                              ? "Deleting…"
                              : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        )}

        {/* Product Availability Tab */}
        {activeTab === "availability" && (
          <article className="panel">
            <h2>Product Availability</h2>
            <p>Enable or disable products for purchase</p>

            <div className="stack-form">
              <h3>Default Products</h3>
              <label
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <input
                  type="checkbox"
                  checked={tempAvailability.studentLanyard}
                  onChange={(e) =>
                    setTempAvailability({
                      ...tempAvailability,
                      studentLanyard: e.target.checked,
                    })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Student Lanyard</span>
              </label>

              <label
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <input
                  type="checkbox"
                  checked={tempAvailability.staffLanyard}
                  onChange={(e) =>
                    setTempAvailability({
                      ...tempAvailability,
                      staffLanyard: e.target.checked,
                    })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Staff Lanyard</span>
              </label>

              <label
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <input
                  type="checkbox"
                  checked={tempAvailability.staffIdNew}
                  onChange={(e) =>
                    setTempAvailability({
                      ...tempAvailability,
                      staffIdNew: e.target.checked,
                    })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Staff ID Card (New)</span>
              </label>

              <label
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <input
                  type="checkbox"
                  checked={tempAvailability.staffIdRenewal}
                  onChange={(e) =>
                    setTempAvailability({
                      ...tempAvailability,
                      staffIdRenewal: e.target.checked,
                    })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Staff ID Card (Renewal)</span>
              </label>

              <button
                className="primary-action"
                type="button"
                onClick={() => setShowAvailabilityConfirm(true)}
                disabled={loadingStates.availabilityConfirm}
              >
                {loadingStates.availabilityConfirm
                  ? "Saving…"
                  : "Save Default Availability"}
              </button>
            </div>

            {customProducts.length > 0 && (
              <div style={{ marginTop: "32px" }}>
                <h3>Custom Products</h3>
                {customProducts.map((product) => (
                  <label
                    key={product.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: "12px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={product.available}
                      onChange={() =>
                        handleToggleProductAvailability(product.id)
                      }
                      style={{ width: "auto", minHeight: "auto" }}
                    />
                    <span>
                      {product.name} ({product.category})
                    </span>
                    <span style={{ marginLeft: "auto", color: "var(--muted)" }}>
                      ₦{product.price.toLocaleString()}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </article>
        )}
      </main>

      {/* Price Confirmation Modal */}
      {showPriceConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirm Price Update</h3>
            <p>Are you sure you want to update the prices?</p>
            <div className="inline-actions">
              <button
                className="primary-action"
                type="button"
                onClick={handlePriceConfirm}
                disabled={loadingStates.priceConfirm}
              >
                {loadingStates.priceConfirm ? "Confirming…" : "Confirm"}
              </button>
              <button
                className="ghost-action"
                type="button"
                onClick={handlePriceCancel}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Availability Confirmation Modal */}
      {showAvailabilityConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirm Availability Update</h3>
            <p>Are you sure you want to update product availability?</p>
            <div className="inline-actions">
              <button
                className="primary-action"
                type="button"
                onClick={handleAvailabilityConfirm}
                disabled={loadingStates.availabilityConfirm}
              >
                {loadingStates.availabilityConfirm ? "Confirming…" : "Confirm"}
              </button>
              <button
                className="ghost-action"
                type="button"
                onClick={handleAvailabilityCancel}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Change Password</h3>
            <div className="stack-form">
              <label>
                Current Password
                <input
                  type="password"
                  value={passwordForm.current}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      current: e.target.value,
                    })
                  }
                  disabled={loadingStates.changePassword}
                />
              </label>
              <label>
                New Password
                <input
                  type="password"
                  value={passwordForm.new}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, new: e.target.value })
                  }
                  disabled={loadingStates.changePassword}
                />
              </label>
              <label>
                Confirm New Password
                <input
                  type="password"
                  value={passwordForm.confirm}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      confirm: e.target.value,
                    })
                  }
                  disabled={loadingStates.changePassword}
                />
              </label>
              <div className="inline-actions">
                <button
                  className="primary-action"
                  type="button"
                  onClick={handleChangePassword}
                  disabled={loadingStates.changePassword}
                >
                  {loadingStates.changePassword
                    ? "Changing…"
                    : "Change Password"}
                </button>
                <button
                  className="ghost-action"
                  type="button"
                  onClick={() => setShowPasswordForm(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pickup Confirmation Modal */}
      {showPickupModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirm Pickup</h3>
            <div style={{ display: "grid", gap: "12px", marginBottom: "16px" }}>
              <p>
                <strong>Name:</strong> {selectedUser.name}
              </p>
              <p>
                <strong>ID Number:</strong> {selectedUser.idNumber}
              </p>
              <p>
                <strong>Phone:</strong> {selectedUser.phone}
              </p>
              <p>
                <strong>Email:</strong> {selectedUser.email}
              </p>
              <p>
                <strong>Category:</strong> {selectedUser.category}
              </p>
              <p>
                <strong>Product:</strong> {selectedUser.productType}
              </p>
              <p>
                <strong>Purchase Date:</strong> {selectedUser.purchaseDate}
              </p>
              <p>
                <strong>Payment Status:</strong> {selectedUser.paymentStatus}
              </p>
            </div>
            <div className="inline-actions">
              <button
                className="primary-action"
                type="button"
                onClick={() => handleConfirmPickup(selectedUser.id)}
                disabled={
                  loadingStates.confirmPickup ||
                  selectedUser.paymentStatus !== "completed"
                }
              >
                {loadingStates.confirmPickup ? "Confirming…" : "Confirm Pickup"}
              </button>
              <button
                className="ghost-action"
                type="button"
                onClick={() => {
                  setShowPickupModal(false);
                  setSelectedUser(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document View Modal */}
      {showDocumentModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Documents - {selectedUser.name}</h3>
            <div style={{ display: "grid", gap: "12px", marginBottom: "16px" }}>
              <p>
                <strong>ID Number:</strong> {selectedUser.idNumber}
              </p>
              <p>
                <strong>Category:</strong> {selectedUser.category}
              </p>
              <div>
                <strong>Uploaded Documents:</strong>
                <ul style={{ marginTop: "8px" }}>
                  {selectedUser.documents?.map((doc, index) => (
                    <li
                      key={index}
                      style={{
                        padding: "8px",
                        background: "#f6f8fc",
                        marginBottom: "4px",
                        borderRadius: "6px",
                      }}
                    >
                      {doc}
                      <a
                        href="#"
                        style={{
                          marginLeft: "12px",
                          color: "#0f4a90",
                          fontWeight: 700,
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          alert(`Viewing ${doc}`);
                        }}
                      >
                        View
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <button
              className="ghost-action"
              type="button"
              onClick={() => {
                setShowDocumentModal(false);
                setSelectedUser(null);
              }}
              disabled={loadingStates.approveDocuments}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Feedback Message Modal */}
      {showMessageModal && (
        <div className="modal-overlay" onMouseDown={closeMessageModal}>
          <div
            className={`modal-content feedback-modal ${messageDetails.tone}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              type="button"
              aria-label="Close message"
              onClick={closeMessageModal}
            >
              ×
            </button>

            <div className={`feedback-icon ${messageDetails.tone}`}>
              {messageDetails.icon}
            </div>

            <div>
              <p className="eyebrow">Admin notification</p>
              <h3 id="feedback-modal-title">{messageDetails.title}</h3>
              <p className="feedback-message">{message}</p>
            </div>

            <button
              className="primary-action"
              type="button"
              onClick={closeMessageModal}
            >
              {messageDetails.actionLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuperAdminPage;
