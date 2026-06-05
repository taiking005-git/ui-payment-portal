import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
} from "../api/adminApi";
import { isBackendEnabled } from "../api/config";
import { useAuth } from "../context/AuthContext";

function SuperAdminPage() {
  const navigate = useNavigate();
  const { 
    verificationData, 
    uploadVerificationFiles, 
    resetVerificationData, 
    adminLogout, 
    customProducts, 
    saveCustomProducts,
    adminsList,
    saveAdminsList,
    currentAdmin,
  } = useAuth();
  
  // State management
  const [activeTab, setActiveTab] = useState("dashboard");
  const [message, setMessage] = useState("");
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  
  // Price management
  const [prices, setPrices] = useState({
    studentLanyard: 2500,
    staffLanyard: 2500,
    staffIdNew: 6500,
    staffIdRenewal: 4500,
  });
  const [tempPrices, setTempPrices] = useState({ ...prices });
  const [showPriceConfirm, setShowPriceConfirm] = useState(false);
  
  // Pickup points management
  const [pickupPoints, setPickupPoints] = useState([
    "Student Affairs Division",
    "Faculty Office",
    "ICT Centre",
  ]);
  const [pickupPointRecords, setPickupPointRecords] = useState([]);
  const [newPickupPoint, setNewPickupPoint] = useState("");
  
  // Admin user management
  const [newAdmin, setNewAdmin] = useState({ username: "", password: "", role: "Admin" });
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
  const [passwordForm, setPasswordForm] = useState({ current: "", new: "", confirm: "" });
  
  // Sales and reports
  const [salesData, setSalesData] = useState([
    {
      id: 1,
      name: "John Doe",
      idNumber: "123456",
      phone: "08012345678",
      email: "john@example.com",
      category: "student",
      productType: "lanyard",
      amount: 2500,
      purchaseDate: "2026-06-01",
      pickupConfirmed: false,
      pickupDate: null,
      documents: ["passport.jpg", "id-card.jpg"],
    },
    {
      id: 2,
      name: "Jane Smith",
      idNumber: "PF789",
      phone: "08098765432",
      email: "jane@example.com",
      category: "staff",
      productType: "card",
      amount: 6500,
      purchaseDate: "2026-06-02",
      pickupConfirmed: false,
      pickupDate: null,
      documents: ["passport.jpg"],
    },
  ]);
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
  const [tempAvailability, setTempAvailability] = useState({ ...productAvailability });
  const [showAvailabilityConfirm, setShowAvailabilityConfirm] = useState(false);

  // Add new product
  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    category: "student",
    description: "",
  });

  const studentCount = useMemo(() => Object.keys(verificationData.students).length, [verificationData]);
  const staffCount = useMemo(() => Object.keys(verificationData.staffs).length, [verificationData]);

  const applyProducts = (products) => {
    setAllProducts(products);
    const bySlug = Object.fromEntries(products.map((product) => [product.slug, product]));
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
    saveCustomProducts(products.filter((product) => product.isCustom));
  };

  const loadAdminData = async () => {
    if (!isBackendEnabled) return;
    const [products, points, transactions, admins] = await Promise.all([
      listProductsApi(),
      listPickupPointsApi(),
      listTransactionsApi(),
      listAdminsApi(),
    ]);

    applyProducts(products);
    setPickupPointRecords(points);
    setPickupPoints(points.map((point) => point.name));
    setSalesData(transactions);
    if (admins.length) saveAdminsList(admins);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // Check if current admin has permission
  const hasPermission = (permission) => {
    if (!currentAdmin) return true; // Fallback for superadmin
    if (currentAdmin.permissions.includes("all")) return true;
    return currentAdmin.permissions.includes(permission);
  };

  // Get available tabs based on permissions
  const availableTabs = useMemo(() => {
    const tabs = [{ id: "dashboard", label: "Dashboard Overview" }];
    
    if (hasPermission("upload")) tabs.push({ id: "upload", label: "Upload Excel Records" });
    if (hasPermission("sales")) tabs.push({ id: "sales", label: "View Sales & Reports" });
    if (hasPermission("confirm-pickup")) tabs.push({ id: "confirm-pickup", label: "Confirm Pickup" });
    if (hasPermission("documents")) tabs.push({ id: "documents", label: "Review Documents" });
    if (hasPermission("add-product")) tabs.push({ id: "add-product", label: "Add New Product" });
    if (hasPermission("prices")) tabs.push({ id: "prices", label: "Set Prices" });
    if (hasPermission("availability")) tabs.push({ id: "availability", label: "Product Availability" });
    if (hasPermission("pickup")) tabs.push({ id: "pickup", label: "Pickup Points" });
    if (hasPermission("admins")) tabs.push({ id: "admins", label: "User Management" });
    
    return tabs;
  }, [currentAdmin]);

  // Helper function to show message modal
  const showMessage = (msg) => {
    setMessage(msg);
    setShowMessageModal(true);
  };

  // File upload handler
  const handleUpload = async (event) => {
    setMessage("");
    const files = Array.from(event.target.files ?? []);

    if (!files.length) {
      return;
    }

    setIsUploading(true);
    try {
      const parsed = await uploadVerificationFiles(files);
      showMessage(
        `Verification records updated successfully!\nStudents: ${Object.keys(parsed.students).length}\nStaff: ${Object.keys(parsed.staffs).length}`
      );
    } catch {
      showMessage("Upload failed. Please ensure files are valid .xlsx/.xls/.csv documents.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  // Price management handlers
  const handlePriceConfirm = async () => {
    if (isBackendEnabled) {
      const priceUpdates = [
        ["student-lanyard", tempPrices.studentLanyard],
        ["staff-lanyard", tempPrices.staffLanyard],
        ["staff-id-new", tempPrices.staffIdNew],
        ["staff-id-renewal", tempPrices.staffIdRenewal],
      ];
      await Promise.all(priceUpdates.map(([slug, price]) => {
        const product = allProducts.find((item) => item.slug === slug);
        return product ? updateProductApi(product.id, { price: Number(price) }) : Promise.resolve(null);
      }));
      applyProducts(await listProductsApi());
      setShowPriceConfirm(false);
      showMessage("Prices updated successfully!");
      return;
    }

    setPrices({ ...tempPrices });
    setShowPriceConfirm(false);
    showMessage("Prices updated successfully!");
  };

  const handlePriceCancel = () => {
    setTempPrices({ ...prices });
    setShowPriceConfirm(false);
  };

  // Pickup point handlers
  const handleAddPickupPoint = async () => {
    if (newPickupPoint.trim() && !pickupPoints.includes(newPickupPoint.trim())) {
      if (isBackendEnabled) {
        await createPickupPointApi(newPickupPoint.trim());
        const points = await listPickupPointsApi();
        setPickupPointRecords(points);
        setPickupPoints(points.map((point) => point.name));
        setNewPickupPoint("");
        showMessage("Pickup point added successfully!");
        return;
      }

      setPickupPoints([...pickupPoints, newPickupPoint.trim()]);
      setNewPickupPoint("");
      showMessage("Pickup point added successfully!");
    }
  };

  const handleDeletePickupPoint = async (point) => {
    if (isBackendEnabled) {
      const record = pickupPointRecords.find((item) => item.name === point);
      if (record) {
        await deletePickupPointApi(record.id);
        const points = await listPickupPointsApi();
        setPickupPointRecords(points);
        setPickupPoints(points.map((item) => item.name));
      }
      showMessage("Pickup point deleted successfully!");
      return;
    }

    setPickupPoints(pickupPoints.filter((p) => p !== point));
    showMessage("Pickup point deleted successfully!");
  };

  // Admin management handlers
  const handleCreateAdmin = async () => {
    if (newAdmin.username && newAdmin.password && selectedPermissions.length > 0) {
      if (isBackendEnabled) {
        const created = await createAdminApi({
          username: newAdmin.username,
          password: newAdmin.password,
          role: newAdmin.role,
          permissions: selectedPermissions,
        });
        if (!created) {
          showMessage("Admin creation failed. Check password length and permissions.");
          return;
        }
        saveAdminsList(await listAdminsApi());
        setNewAdmin({ username: "", password: "", role: "Admin" });
        setSelectedPermissions([]);
        setShowAdminForm(false);
        showMessage("Admin created successfully with selected permissions!");
        return;
      }

      const admin = {
        id: Date.now(),
        username: newAdmin.username,
        password: newAdmin.password, // In production, this should be hashed
        role: newAdmin.role,
        permissions: selectedPermissions,
        createdAt: new Date().toISOString().split("T")[0],
      };
      const updatedAdmins = [...adminsList, admin];
      saveAdminsList(updatedAdmins);
      setNewAdmin({ username: "", password: "", role: "Admin" });
      setSelectedPermissions([]);
      setShowAdminForm(false);
      showMessage("Admin created successfully with selected permissions!");
    } else {
      showMessage("Please fill in username, password and select at least one permission!");
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    if (window.confirm("Are you sure you want to delete this admin?")) {
      if (isBackendEnabled) {
        await deleteAdminApi(adminId);
        saveAdminsList(await listAdminsApi());
        showMessage("Admin deleted successfully!");
        return;
      }

      const updatedAdmins = adminsList.filter((a) => a.id !== adminId);
      saveAdminsList(updatedAdmins);
      showMessage("Admin deleted successfully!");
    }
  };

  const handleTogglePermission = (permissionId) => {
    if (selectedPermissions.includes(permissionId)) {
      setSelectedPermissions(selectedPermissions.filter(p => p !== permissionId));
    } else {
      setSelectedPermissions([...selectedPermissions, permissionId]);
    }
  };

  // Password change handler
  const handleChangePassword = async () => {
    if (passwordForm.new === passwordForm.confirm && passwordForm.current) {
      if (isBackendEnabled) {
        const changed = await changeAdminPasswordApi(passwordForm.current, passwordForm.new);
        if (!changed) {
          showMessage("Current password is incorrect or the new password is too short.");
          return;
        }
      }
      setShowPasswordForm(false);
      setPasswordForm({ current: "", new: "", confirm: "" });
      showMessage("Password changed successfully!");
    } else {
      showMessage("Passwords do not match or current password is incorrect!");
    }
  };

  // Product availability handlers
  const handleAvailabilityConfirm = async () => {
    if (isBackendEnabled) {
      const availabilityUpdates = [
        ["student-lanyard", tempAvailability.studentLanyard],
        ["staff-lanyard", tempAvailability.staffLanyard],
        ["staff-id-new", tempAvailability.staffIdNew],
        ["staff-id-renewal", tempAvailability.staffIdRenewal],
      ];
      await Promise.all(availabilityUpdates.map(([slug, available]) => {
        const product = allProducts.find((item) => item.slug === slug);
        return product ? setProductAvailabilityApi(product.id, available) : Promise.resolve(null);
      }));
      applyProducts(await listProductsApi());
      setShowAvailabilityConfirm(false);
      showMessage("Product availability updated successfully!");
      return;
    }

    setProductAvailability({ ...tempAvailability });
    setShowAvailabilityConfirm(false);
    showMessage("Product availability updated successfully!");
  };

  const handleAvailabilityCancel = () => {
    setTempAvailability({ ...productAvailability });
    setShowAvailabilityConfirm(false);
  };

  // Add new product handlers
  const handleAddProduct = async () => {
    if (newProduct.name.trim() && newProduct.price && Number(newProduct.price) > 0) {
      if (isBackendEnabled) {
        const created = await createProductApi({
          name: newProduct.name.trim(),
          price: Number(newProduct.price),
          category: newProduct.category,
          description: newProduct.description.trim(),
          productType: "custom",
          available: true,
        });
        if (!created) {
          showMessage("Product creation failed. Please check the product details.");
          return;
        }
        applyProducts(await listProductsApi());
        setNewProduct({ name: "", price: "", category: "student", description: "" });
        showMessage("Product added successfully!");
        return;
      }

      const product = {
        id: Date.now(),
        name: newProduct.name.trim(),
        price: Number(newProduct.price),
        category: newProduct.category,
        description: newProduct.description.trim(),
        available: true,
        createdAt: new Date().toISOString().split("T")[0],
      };
      const updatedProducts = [...customProducts, product];
      saveCustomProducts(updatedProducts);
      setNewProduct({ name: "", price: "", category: "student", description: "" });
      showMessage("Product added successfully!");
    } else {
      showMessage("Please fill in product name and valid price!");
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      if (isBackendEnabled) {
        await deleteProductApi(productId);
        applyProducts(await listProductsApi());
        showMessage("Product deleted successfully!");
        return;
      }

      const updatedProducts = customProducts.filter((p) => p.id !== productId);
      saveCustomProducts(updatedProducts);
      showMessage("Product deleted successfully!");
    }
  };

  const handleToggleProductAvailability = async (productId) => {
    if (isBackendEnabled) {
      const product = allProducts.find((p) => p.id === productId);
      if (product) {
        await setProductAvailabilityApi(productId, !product.available);
        applyProducts(await listProductsApi());
      }
      return;
    }

    const updatedProducts = customProducts.map((p) =>
      p.id === productId ? { ...p, available: !p.available } : p
    );
    saveCustomProducts(updatedProducts);
  };

  const handleUpdateProductPrice = async (productId, newPrice) => {
    if (isBackendEnabled) {
      await updateProductApi(productId, { price: Number(newPrice) });
      applyProducts(await listProductsApi());
      return;
    }

    const updatedProducts = customProducts.map((p) =>
      p.id === productId ? { ...p, price: Number(newPrice) } : p
    );
    saveCustomProducts(updatedProducts);
  };

  // Pickup confirmation handler
  const handleConfirmPickup = async (saleId) => {
    if (isBackendEnabled) {
      const updated = await confirmPickupApi(saleId);
      setSalesData((sales) => sales.map((sale) => (sale.id === saleId ? updated : sale)));
      setShowPickupModal(false);
      setSelectedUser(null);
      showMessage("Pickup confirmed successfully!");
      return;
    }

    setSalesData(
      salesData.map((sale) =>
        sale.id === saleId
          ? {
              ...sale,
              pickupConfirmed: true,
              pickupDate: new Date().toISOString(),
            }
          : sale
      )
    );
    setShowPickupModal(false);
    setSelectedUser(null);
    showMessage("Pickup confirmed successfully!");
  };

  // Document review handlers
  const handleViewDocuments = (sale) => {
    setSelectedUser(sale);
    setShowDocumentModal(true);
  };

  const handleApproveDocuments = async (saleId) => {
    if (isBackendEnabled) {
      const sale = salesData.find((item) => item.id === saleId);
      const pendingDocument = sale?.documents?.find((doc) => !doc.approved);
      if (!pendingDocument) {
        showMessage("No pending document found for this transaction.");
        return;
      }
      await approveDocumentApi(pendingDocument.id);
      setSalesData(await listTransactionsApi());
      showMessage("Documents approved successfully!");
      return;
    }

    setSalesData(
      salesData.map((sale) =>
        sale.id === saleId ? { ...sale, documentsApproved: true } : sale
      )
    );
    showMessage("Documents approved successfully!");
  };

  // Filtered sales data
  const filteredSales = useMemo(() => {
    return salesData.filter((sale) => {
      const matchesSearch =
        sale.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sale.idNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sale.phone.includes(searchTerm) ||
        sale.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = filterCategory === "all" || sale.category === filterCategory;
      const matchesProduct = filterProductType === "all" || sale.productType === filterProductType;

      return matchesSearch && matchesCategory && matchesProduct;
    });
  }, [salesData, searchTerm, filterCategory, filterProductType]);

  // Filtered pickup data
  const filteredPickupSales = useMemo(() => {
    return salesData.filter((sale) => {
      const matchesSearch =
        sale.name.toLowerCase().includes(pickupSearchTerm.toLowerCase()) ||
        sale.idNumber.toLowerCase().includes(pickupSearchTerm.toLowerCase()) ||
        sale.phone.includes(pickupSearchTerm) ||
        sale.email.toLowerCase().includes(pickupSearchTerm.toLowerCase());

      const matchesCategory = pickupFilterCategory === "all" || sale.category === pickupFilterCategory;

      return matchesSearch && matchesCategory && !sale.pickupConfirmed;
    });
  }, [salesData, pickupSearchTerm, pickupFilterCategory]);

  // Generate report handler
  const handleGenerateReport = () => {
    const reportCategory = prompt("Select category: all, student, staff, lanyard, or card");
    if (!reportCategory) return;

    let reportData = salesData;
    if (reportCategory === "student") {
      reportData = salesData.filter((s) => s.category === "student");
    } else if (reportCategory === "staff") {
      reportData = salesData.filter((s) => s.category === "staff");
    } else if (reportCategory === "lanyard") {
      reportData = salesData.filter((s) => s.productType === "lanyard");
    } else if (reportCategory === "card") {
      reportData = salesData.filter((s) => s.productType === "card");
    }

    const csv = [
      ["Name", "ID Number", "Phone", "Email", "Category", "Product", "Amount", "Purchase Date", "Pickup Confirmed"],
      ...reportData.map((s) => [
        s.name,
        s.idNumber,
        s.phone,
        s.email,
        s.category,
        s.productType,
        s.amount,
        s.purchaseDate,
        s.pickupConfirmed ? "Yes" : "No",
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report-${reportCategory}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    showMessage("Report generated successfully!");
  };

  const handleLogout = () => {
    adminLogout();
    navigate("/");
  };

  return (
    <div className="admin-dashboard-layout">
      <aside className="admin-sidebar">
        <div className="brand">
          <div className="brand-mark">UI</div>
          <div className="brand-copy">
            <strong>Super Admin</strong>
            <small className="admin-eyebrow">Control Panel</small>
          </div>
        </div>

        <nav className="admin-sidebar-menu">
          {availableTabs.map((tab) => (
            <button
              key={tab.id}
              className={`admin-menu-item ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <button className="ghost-action" type="button" onClick={() => setShowPasswordForm(true)}>
          Change Password
        </button>
        <button className="ghost-action" type="button" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-dashboard-content">

        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <article className="panel">
            <p className="eyebrow">Super Admin Dashboard</p>
            <h2>Operations Overview</h2>
            <p>Welcome to the UI Identity Products Portal Admin Dashboard</p>

            <div className="dashboard-metrics-grid">
              <button type="button" className="metric-card" onClick={() => setActiveTab("sales")}>
                <span>Total Sales</span>
                <strong>
                  {new Intl.NumberFormat("en-NG", {
                    style: "currency",
                    currency: "NGN",
                    maximumFractionDigits: 0,
                  }).format(salesData.reduce((sum, sale) => sum + sale.amount, 0))}
                </strong>
                <small>Click to view sales report</small>
              </button>

              <button type="button" className="metric-card" onClick={() => setActiveTab("confirm-pickup")}>
                <span>Pending Pickups</span>
                <strong>{salesData.filter((s) => !s.pickupConfirmed).length}</strong>
                <small>Click to confirm pickups</small>
              </button>

              <button type="button" className="metric-card" onClick={() => setActiveTab("documents")}>
                <span>Pending Documents</span>
                <strong>{salesData.filter((s) => !s.documentsApproved).length}</strong>
                <small>Click to review documents</small>
              </button>

              <button type="button" className="metric-card" onClick={() => setActiveTab("upload")}>
                <span>Verified Records</span>
                <strong>{studentCount + staffCount}</strong>
                <small>Click to upload more records</small>
              </button>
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
              Upload one or more Excel files (.xlsx, .xls, .csv) containing student matric numbers and staff PF numbers. 
              Users are verified against this data before they can access purchase pages.
            </p>
            <label>
              Select Excel or CSV files
              <input
                type="file"
                accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                multiple
                onChange={handleUpload}
              />
            </label>
            {isUploading && <p className="helper">Processing file(s)...</p>}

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
              <button className="secondary-action compact" type="button" onClick={resetVerificationData}>
                Clear uploaded records
              </button>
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
                  onChange={(e) => setTempPrices({ ...tempPrices, studentLanyard: Number(e.target.value) })}
                />
              </label>

              <label>
                Staff Lanyard Price (NGN)
                <input
                  type="number"
                  value={tempPrices.staffLanyard}
                  onChange={(e) => setTempPrices({ ...tempPrices, staffLanyard: Number(e.target.value) })}
                />
              </label>

              <label>
                Staff ID Card (New) Price (NGN)
                <input
                  type="number"
                  value={tempPrices.staffIdNew}
                  onChange={(e) => setTempPrices({ ...tempPrices, staffIdNew: Number(e.target.value) })}
                />
              </label>

              <label>
                Staff ID Card (Renewal) Price (NGN)
                <input
                  type="number"
                  value={tempPrices.staffIdRenewal}
                  onChange={(e) => setTempPrices({ ...tempPrices, staffIdRenewal: Number(e.target.value) })}
                />
              </label>

              <button
                className="primary-action"
                type="button"
                onClick={() => setShowPriceConfirm(true)}
              >
                Save Default Prices
              </button>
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
                              value={product.price}
                              onChange={(e) => handleUpdateProductPrice(product.id, e.target.value)}
                              style={{ width: "120px", minHeight: "36px" }}
                            />
                          </td>
                          <td style={{ textTransform: "capitalize" }}>{product.category}</td>
                          <td>
                            <button
                              className="secondary-action compact"
                              type="button"
                              onClick={() => showMessage("Price updated successfully!")}
                            >
                              Update
                            </button>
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
              <button className="primary-action" type="button" onClick={handleAddPickupPoint}>
                Add Pickup Point
              </button>
            </div>

            <div style={{ marginTop: "24px" }}>
              <h3>Current Pickup Points</h3>
              <ul style={{ listStyle: "none", padding: 0 }}>
                {pickupPoints.map((point, index) => (
                  <li
                    key={index}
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
                    <button
                      className="ghost-action compact"
                      type="button"
                      onClick={() => handleDeletePickupPoint(point)}
                      style={{ minHeight: "32px", color: "#b42318" }}
                    >
                      Delete
                    </button>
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

            <button
              className="primary-action"
              type="button"
              onClick={() => setShowAdminForm(!showAdminForm)}
              style={{ marginBottom: "16px" }}
            >
              {showAdminForm ? "Cancel" : "Create New Admin"}
            </button>

            {showAdminForm && (
              <div className="stack-form" style={{ marginBottom: "24px", padding: "16px", background: "#f6f8fc", borderRadius: "10px" }}>
                <label>
                  Username
                  <input
                    type="text"
                    value={newAdmin.username}
                    onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    value={newAdmin.password}
                    onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  />
                </label>
                <label>
                  Role
                  <select value={newAdmin.role} onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}>
                    <option>Admin</option>
                  </select>
                </label>

                <div style={{ marginTop: "16px" }}>
                  <h4 style={{ margin: "0 0 12px 0" }}>Select Permissions:</h4>
                  <div style={{ display: "grid", gap: "8px" }}>
                    {availablePermissions.map((perm) => (
                      <label key={perm.id} style={{ display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={selectedPermissions.includes(perm.id)}
                          onChange={() => handleTogglePermission(perm.id)}
                          style={{ width: "auto", minHeight: "auto", cursor: "pointer" }}
                        />
                        <span>{perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button className="primary-action" type="button" onClick={handleCreateAdmin} style={{ marginTop: "16px" }}>
                  Create Admin
                </button>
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
                          <span style={{ color: "var(--ui-blue)", fontWeight: 700 }}>All Permissions</span>
                        ) : (
                          <span style={{ fontSize: "0.85rem" }}>
                            {admin.permissions.length} permission(s)
                          </span>
                        )}
                      </td>
                      <td>{admin.createdAt}</td>
                      <td>
                        {admin.username !== "superadmin" && (
                          <button
                            className="ghost-action compact"
                            type="button"
                            onClick={() => handleDeleteAdmin(admin.id)}
                            style={{ color: "#b42318" }}
                          >
                            Delete
                          </button>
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                  <option value="all">All Categories</option>
                  <option value="student">Student</option>
                  <option value="staff">Staff</option>
                </select>

                <select value={filterProductType} onChange={(e) => setFilterProductType(e.target.value)}>
                  <option value="all">All Products</option>
                  <option value="lanyard">Lanyard</option>
                  <option value="card">ID Card</option>
                </select>

                <button className="primary-action" type="button" onClick={handleGenerateReport}>
                  Generate Report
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
                      <td style={{ textTransform: "capitalize" }}>{sale.category}</td>
                      <td style={{ textTransform: "capitalize" }}>{sale.productType}</td>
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

              <select value={pickupFilterCategory} onChange={(e) => setPickupFilterCategory(e.target.value)}>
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
                      <td style={{ textTransform: "capitalize" }}>{sale.category}</td>
                      <td>
                        <button
                          className="secondary-action compact"
                          type="button"
                          onClick={() => {
                            setSelectedUser(sale);
                            setShowPickupModal(true);
                          }}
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
                      <td style={{ textTransform: "capitalize" }}>{sale.category}</td>
                      <td>{sale.documents?.length || 0} file(s)</td>
                      <td>
                        {sale.documentsApproved ? (
                          <span className="status-pill approved">Approved</span>
                        ) : (
                          <span className="status-pill" style={{ background: "#fff3cd", color: "#856404" }}>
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
                            >
                              Approve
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
            <p>Create new products like books, merchandise, or other items for sale</p>

            <div className="stack-form" style={{ marginBottom: "24px", padding: "16px", background: "#f6f8fc", borderRadius: "10px" }}>
              <label>
                Product Name
                <input
                  type="text"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="e.g., UI Textbook, T-Shirt, Mug"
                />
              </label>

              <label>
                Price (NGN)
                <input
                  type="number"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  placeholder="e.g., 5000"
                />
              </label>

              <label>
                Category
                <select value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}>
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
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  placeholder="Brief description of the product"
                />
              </label>

              <button className="primary-action" type="button" onClick={handleAddProduct}>
                Add Product
              </button>
            </div>

            <h3>Custom Products</h3>
            {customProducts.length === 0 ? (
              <p style={{ color: "var(--muted)", marginTop: "12px" }}>No custom products added yet.</p>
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
                        <td style={{ textTransform: "capitalize" }}>{product.category}</td>
                        <td>{product.description || "—"}</td>
                        <td>
                          <button
                            className="ghost-action compact"
                            type="button"
                            onClick={() => handleToggleProductAvailability(product.id)}
                            style={{
                              color: product.available ? "#0c6a45" : "#856404",
                              background: product.available ? "#d7ffe8" : "#fff3cd",
                              border: "none",
                            }}
                          >
                            {product.available ? "Available" : "Unavailable"}
                          </button>
                        </td>
                        <td>{product.createdAt}</td>
                        <td>
                          <button
                            className="ghost-action compact"
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            style={{ color: "#b42318" }}
                          >
                            Delete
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
              <label style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <input
                  type="checkbox"
                  checked={tempAvailability.studentLanyard}
                  onChange={(e) =>
                    setTempAvailability({ ...tempAvailability, studentLanyard: e.target.checked })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Student Lanyard</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <input
                  type="checkbox"
                  checked={tempAvailability.staffLanyard}
                  onChange={(e) =>
                    setTempAvailability({ ...tempAvailability, staffLanyard: e.target.checked })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Staff Lanyard</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <input
                  type="checkbox"
                  checked={tempAvailability.staffIdNew}
                  onChange={(e) =>
                    setTempAvailability({ ...tempAvailability, staffIdNew: e.target.checked })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Staff ID Card (New)</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <input
                  type="checkbox"
                  checked={tempAvailability.staffIdRenewal}
                  onChange={(e) =>
                    setTempAvailability({ ...tempAvailability, staffIdRenewal: e.target.checked })
                  }
                  style={{ width: "auto", minHeight: "auto" }}
                />
                <span>Staff ID Card (Renewal)</span>
              </label>

              <button
                className="primary-action"
                type="button"
                onClick={() => setShowAvailabilityConfirm(true)}
              >
                Save Default Availability
              </button>
            </div>

            {customProducts.length > 0 && (
              <div style={{ marginTop: "32px" }}>
                <h3>Custom Products</h3>
                {customProducts.map((product) => (
                  <label key={product.id} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                    <input
                      type="checkbox"
                      checked={product.available}
                      onChange={() => handleToggleProductAvailability(product.id)}
                      style={{ width: "auto", minHeight: "auto" }}
                    />
                    <span>{product.name} ({product.category})</span>
                    <span style={{ marginLeft: "auto", color: "var(--muted)" }}>₦{product.price.toLocaleString()}</span>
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
              <button className="primary-action" type="button" onClick={handlePriceConfirm}>
                Confirm
              </button>
              <button className="ghost-action" type="button" onClick={handlePriceCancel}>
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
              <button className="primary-action" type="button" onClick={handleAvailabilityConfirm}>
                Confirm
              </button>
              <button className="ghost-action" type="button" onClick={handleAvailabilityCancel}>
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
                  onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                />
              </label>
              <label>
                New Password
                <input
                  type="password"
                  value={passwordForm.new}
                  onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })}
                />
              </label>
              <label>
                Confirm New Password
                <input
                  type="password"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                />
              </label>
              <div className="inline-actions">
                <button className="primary-action" type="button" onClick={handleChangePassword}>
                  Change Password
                </button>
                <button className="ghost-action" type="button" onClick={() => setShowPasswordForm(false)}>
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
              <p><strong>Name:</strong> {selectedUser.name}</p>
              <p><strong>ID Number:</strong> {selectedUser.idNumber}</p>
              <p><strong>Phone:</strong> {selectedUser.phone}</p>
              <p><strong>Email:</strong> {selectedUser.email}</p>
              <p><strong>Category:</strong> {selectedUser.category}</p>
              <p><strong>Product:</strong> {selectedUser.productType}</p>
              <p><strong>Purchase Date:</strong> {selectedUser.purchaseDate}</p>
            </div>
            <div className="inline-actions">
              <button
                className="primary-action"
                type="button"
                onClick={() => handleConfirmPickup(selectedUser.id)}
              >
                Confirm Pickup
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
              <p><strong>ID Number:</strong> {selectedUser.idNumber}</p>
              <p><strong>Category:</strong> {selectedUser.category}</p>
              <div>
                <strong>Uploaded Documents:</strong>
                <ul style={{ marginTop: "8px" }}>
                  {selectedUser.documents?.map((doc, index) => (
                    <li key={index} style={{ padding: "8px", background: "#f6f8fc", marginBottom: "4px", borderRadius: "6px" }}>
                      {doc}
                      <a
                        href="#"
                        style={{ marginLeft: "12px", color: "#0f4a90", fontWeight: 700 }}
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
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Success Message Modal */}
      {showMessageModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>✓ Success</h3>
            <p style={{ whiteSpace: "pre-line", marginTop: "12px" }}>{message}</p>
            <button
              className="primary-action"
              type="button"
              onClick={() => setShowMessageModal(false)}
              style={{ marginTop: "16px" }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuperAdminPage;
