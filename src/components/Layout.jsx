import { useLocation } from "react-router-dom";

function Layout({ children }) {
  const location = useLocation();
  const isAdminDashboard =
    location.pathname === "/admin/dashboard" ||
    location.pathname === "/admin/pickups";
  const isHome = location.pathname === "/";

  if (isAdminDashboard) {
    return <div style={{ height: "100vh", padding: "20px", background: "linear-gradient(138deg, #e9f2ff 0%, #ffffff 60%, #eefafb 100%)" }}>{children}</div>;
  }

  return (
    <div className={`public-shell${isHome ? " home-shell" : ""}`}>
      <main>{children}</main>
    </div>
  );
}

export default Layout;
