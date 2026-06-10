import { useEffect, useMemo, useState } from "react";
import Button from "../components/Button";
import { confirmPickupApi, listTransactionsApi } from "../api/adminApi";
import { useAuth } from "../context/AuthContext";
import {
  getAdminAssignedLocations,
  getSalePickupLocation,
  isSaleAssignedToAdmin,
  isSuperAdmin,
} from "../utils/adminAccess";

function AdminPickupPage() {
  const { adminLogout, currentAdmin } = useAuth();
  const [sales, setSales] = useState([]);
  const [selectedSale, setSelectedSale] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirming, setIsConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const assignedLocations = useMemo(
    () => getAdminAssignedLocations(currentAdmin),
    [currentAdmin],
  );

  useEffect(() => {
    const loadSales = async () => {
      if (!currentAdmin || isSuperAdmin(currentAdmin)) return;

      setIsLoading(true);
      setError("");
      try {
        const transactions = await listTransactionsApi();
        setSales(
          transactions.filter(
            (sale) =>
              sale.paymentStatus === "completed" &&
              isSaleAssignedToAdmin(sale, currentAdmin),
          ),
        );
      } catch {
        setError("Failed to load assigned pickup records. Please refresh.");
      } finally {
        setIsLoading(false);
      }
    };

    loadSales();
  }, [currentAdmin]);

  const pendingSales = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return sales.filter((sale) => {
      if (sale.pickupConfirmed) return false;
      if (!term) return true;

      return [sale.name, sale.idNumber, sale.phone, sale.email]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [sales, searchTerm]);

  const handleConfirmPickup = async (saleId) => {
    setIsConfirming(true);
    setError("");
    setMessage("");

    try {
      const updated = await confirmPickupApi(saleId);
      if (!updated) {
        setError("Failed to confirm pickup. Please try again.");
        return;
      }

      setSales((currentSales) =>
        currentSales.map((sale) => (sale.id === saleId ? updated : sale)),
      );
      setSelectedSale(null);
      setMessage("Pickup confirmed successfully.");
    } catch {
      setError("Failed to confirm pickup. Please try again.");
    } finally {
      setIsConfirming(false);
    }
  };

  if (!currentAdmin) {
    return (
      <article className="panel single-panel">
        <p className="eyebrow">Checking access</p>
        <h2>Loading admin profile</h2>
        <p>Please wait while we verify your pickup location access.</p>
      </article>
    );
  }

  if (isSuperAdmin(currentAdmin)) {
    return (
      <article className="panel single-panel">
        <p className="eyebrow">Super Admin</p>
        <h2>Use the dashboard</h2>
        <p>Super Admin accounts manage pickups from the main dashboard.</p>
        <a className="secondary-action" href="/admin/dashboard">
          Open Dashboard
        </a>
      </article>
    );
  }

  return (
    <section className="admin-pickup-shell">
      <article className="panel">
        <div className="admin-pickup-header">
          <div>
            <p className="eyebrow">Pickup Admin</p>
            <h2>Confirm Assigned Pickups</h2>
            <p>
              Showing completed sales assigned to your pickup location
              {assignedLocations.length
                ? `: ${assignedLocations.join(", ")}`
                : "."}
            </p>
          </div>
          <Button
            variant="secondary"
            className="secondary-action compact"
            type="button"
            onClick={adminLogout}
          >
            Logout
          </Button>
        </div>

        {!assignedLocations.length && (
          <p className="form-error">
            No pickup location is assigned to this admin account. Contact a Super
            Admin to assign a location.
          </p>
        )}

        {message && <p className="form-success">{message}</p>}
        {error && <p className="form-error">{error}</p>}

        <div className="stack-form">
          <label>
            Search assigned pickups
            <input
              type="search"
              placeholder="Search by name, ID, phone, or email..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </label>
        </div>

        <div className="metrics-row">
          <span>
            <strong>{sales.length}</strong>
            Assigned Sales
          </span>
          <span>
            <strong>{pendingSales.length}</strong>
            Pending Pickups
          </span>
        </div>

        {isLoading ? (
          <div className="loading-state">
            <div className="loading-spinner" />
            <p>Loading assigned pickups...</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>ID Number</th>
                  <th>Phone</th>
                  <th>Product</th>
                  <th>Pickup</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingSales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{sale.name}</td>
                    <td>{sale.idNumber}</td>
                    <td>{sale.phone}</td>
                    <td>{sale.productType}</td>
                    <td>{getSalePickupLocation(sale) || "N/A"}</td>
                    <td>
                      <Button
                        variant="primary"
                        className="primary-action compact"
                        type="button"
                        onClick={() => setSelectedSale(sale)}
                        disabled={isConfirming}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
                {!pendingSales.length && (
                  <tr>
                    <td colSpan="6">No pending pickups for your location.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {selectedSale && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirm Pickup</h3>
            <div style={{ display: "grid", gap: "12px", marginBottom: "16px" }}>
              <p>
                <strong>Name:</strong> {selectedSale.name}
              </p>
              <p>
                <strong>ID Number:</strong> {selectedSale.idNumber}
              </p>
              <p>
                <strong>Phone:</strong> {selectedSale.phone}
              </p>
              <p>
                <strong>Email:</strong> {selectedSale.email}
              </p>
              <p>
                <strong>Product:</strong> {selectedSale.productType}
              </p>
              <p>
                <strong>Pickup:</strong>{" "}
                {getSalePickupLocation(selectedSale) || "N/A"}
              </p>
            </div>
            <div className="inline-actions">
              <Button
                variant="primary"
                className="primary-action"
                type="button"
                onClick={() => handleConfirmPickup(selectedSale.id)}
                disabled={isConfirming}
              >
                {isConfirming ? "Confirming..." : "Confirm Pickup"}
              </Button>
              <Button
                variant="secondary"
                className="ghost-action"
                type="button"
                onClick={() => setSelectedSale(null)}
                disabled={isConfirming}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminPickupPage;
