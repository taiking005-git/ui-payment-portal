import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { initializeRemitaPayment } from "../api/paymentApi";
import { getCatalogApi } from "../api/catalogApi";

const studentPrice = "";

function StudentPurchasePage() {
  const navigate = useNavigate();
  const { verifiedUser, clearVerifiedUser } = useAuth();
  const [pickupPoint, setPickupPoint] = useState("Student Affairs Division");
  const [price, setPrice] = useState(studentPrice);
  const [pickupPoints, setPickupPoints] = useState([]);
  const [paid, setPaid] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentReference, setPaymentReference] = useState("");
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);

  // Get email and phone from verified user profile
  const userEmail = verifiedUser?.profile?.email || "";
  const userPhone = verifiedUser?.profile?.phone || "";

  useEffect(() => {
    const loadCatalog = async () => {
      setIsCatalogLoading(true);
      try {
        const catalog = await getCatalogApi();
        if (!catalog) return;

        const product = catalog.products?.find(
          (item) => item.slug === "student-lanyard",
        );
        const points = catalog.pickupPoints?.map((point) => point.name) || [];
        if (product) setPrice(product.price);
        if (points.length) {
          setPickupPoints(points);
          setPickupPoint(points[0]);
        }
      } finally {
        setIsCatalogLoading(false);
      }
    };

    loadCatalog();
  }, []);

  const handlePay = async () => {
    if (!userEmail || !userPhone) {
      alert(
        "Your email or phone number is missing from the records. Please contact the administrator.",
      );
      return;
    }

    setIsProcessing(true);
    try {
      const paymentData = {
        amount: price,
        email: userEmail,
        name: verifiedUser?.profile?.name || "Student",
        phone: userPhone,
        idNumber: verifiedUser?.profile?.matricNumber || verifiedUser?.id,
        userType: "student",
        productType: "lanyard",
        description: `UI Student Lanyard - ${verifiedUser?.profile?.matricNumber}`,
        pickupPoint: pickupPoint,
      };

      const response = await initializeRemitaPayment(paymentData);

      if (response.success) {
        setPaymentReference(response.rrr);

        // If backend provides payment URL, redirect to Remita
        if (response.paymentUrl) {
          window.location.href = response.paymentUrl;
        } else {
          // Mock success for development
          setPaid(true);
          alert(
            `Payment initialized!\nRRR: ${response.rrr}\n\nNote: Backend API integration pending for live Remita payment.`,
          );
        }
      } else {
        alert("Payment initialization failed. Please try again.");
      }
    } catch (error) {
      console.error("Payment error:", error);
      alert("An error occurred during payment. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const logout = () => {
    clearVerifiedUser();
    navigate("/");
  };

  return (
    <section className="two-column">
      {isCatalogLoading ? (
        <div className="loading-state" style={{ gridColumn: "1 / -1" }}>
          <div className="loading-spinner" />
          <p>Loading purchase details...</p>
        </div>
      ) : (
        <article className="panel">
          <p className="eyebrow">Student purchase</p>
          <h2>UI Branded Lanyard</h2>

          <div
            style={{
              marginBottom: "20px",
              padding: "16px",
              background: "#f6f8fc",
              borderRadius: "10px",
            }}
          >
            <h3 style={{ margin: "0 0 12px 0", color: "var(--ui-blue)" }}>
              Verified Student Information
            </h3>
            <p style={{ margin: "4px 0" }}>
              <strong>Name:</strong> {verifiedUser?.profile?.name || "N/A"}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>Matric Number:</strong>{" "}
              {verifiedUser?.profile?.matricNumber || verifiedUser?.id}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>Department:</strong>{" "}
              {verifiedUser?.profile?.department || "N/A"}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>Email:</strong> {userEmail || "Not provided"}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>Phone:</strong> {userPhone || "Not provided"}
            </p>
          </div>

          <div className="product-row">
            <span>Amount</span>
            <strong>
              {new Intl.NumberFormat("en-NG", {
                style: "currency",
                currency: "NGN",
                maximumFractionDigits: 0,
              }).format(price)}
            </strong>
          </div>

          <label>
            Pickup point
            <select
              value={pickupPoint}
              onChange={(event) => setPickupPoint(event.target.value)}
            >
              {pickupPoints.map((point) => (
                <option key={point}>{point}</option>
              ))}
            </select>
          </label>

          <button
            className="primary-action"
            onClick={handlePay}
            type="button"
            disabled={isProcessing || isCatalogLoading}
          >
            {isProcessing ? "Processing..." : "Proceed to Pay with Remita"}
          </button>
          <button className="ghost-action" onClick={logout} type="button">
            cancel
          </button>
        </article>
      )}

      {!isCatalogLoading && (
        <aside className="panel panel-soft success-panel">
          <h3>Payment Summary</h3>
          <p>
            <strong>Product:</strong> UI Branded Lanyard
          </p>
          <p>
            <strong>Amount:</strong> ₦{price.toLocaleString()}
          </p>
          <p>
            <strong>Pickup:</strong> {pickupPoint}
          </p>

          {paid && paymentReference && (
            <div className="pickup-ticket">
              <span>Payment Status</span>
              <strong>Initialized</strong>
              <small>RRR: {paymentReference}</small>
              <small style={{ marginTop: "8px" }}>
                Your lanyard will be ready for pickup after payment
                confirmation.
              </small>
            </div>
          )}

          {!paid && (
            <p style={{ marginTop: "16px", color: "var(--muted)" }}>
              Complete your payment through Remita secure payment gateway.
            </p>
          )}
        </aside>
      )}
    </section>
  );
}

export default StudentPurchasePage;
