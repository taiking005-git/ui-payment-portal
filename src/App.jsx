import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import VerifiedRoute from "./components/VerifiedRoute";
import AdminRoute from "./components/AdminRoute";
import HomePage from "./pages/HomePage";
import VerifyPage from "./pages/VerifyPage";
import StudentPurchasePage from "./pages/StudentPurchasePage";
import StaffPurchasePage from "./pages/StaffPurchasePage";
import AdminLoginPage from "./pages/AdminLoginPage";
import SuperAdminPage from "./pages/SuperAdminPage";
import AdminPickupPage from "./pages/AdminPickupPage";
import PaymentPage from "./pages/PaymentPage";
import ReceiptPage from "./pages/ReceiptPage";
import { CatalogProvider } from "./context/CatalogContext";

function App() {
  return (
    <CatalogProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/verify/:role" element={<VerifyPage />} />

          <Route
            path="/purchase/student"
            element={
              <VerifiedRoute role="student">
                <StudentPurchasePage />
              </VerifiedRoute>
            }
          />
          <Route
            path="/purchase/staff"
            element={
              <VerifiedRoute role="staff">
                <StaffPurchasePage />
              </VerifiedRoute>
            }
          />

          <Route path="/payment/processing" element={<PaymentPage />} />
          <Route path="/payment/success" element={<ReceiptPage />} />
          <Route path="/payment/failed" element={<ReceiptPage />} />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/dashboard"
            element={
              <AdminRoute>
                <SuperAdminPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/pickups"
            element={
              <AdminRoute>
                <AdminPickupPage />
              </AdminRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </CatalogProvider>
  );
}

export default App;
