import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { initializeRemitaPayment, submitRemitaForm } from "../api/paymentApi";
import { getCatalogApi } from "../api/catalogApi";

const PRICES = {
  Lanyard: 0,
  "ID Card": 0,
  "ID Card Renewal": 0,
};

function StaffPurchasePage() {
  const navigate = useNavigate();
  const { verifiedUser, clearVerifiedUser } = useAuth();
  const [product, setProduct] = useState("Lanyard");
  const [cardMode, setCardMode] = useState("New");
  const [prices, setPrices] = useState(PRICES);
  const [paid, setPaid] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentReference, setPaymentReference] = useState("");

  // Get email and phone from verified user profile
  const userEmail = verifiedUser?.profile?.email || "";
  const userPhone = verifiedUser?.profile?.phone || "";

  const amount = useMemo(() => {
    if (product === "Lanyard") {
      return prices.Lanyard;
    }
    return cardMode === "Renewal"
      ? prices["ID Card Renewal"]
      : prices["ID Card"];
  }, [product, cardMode, prices]);

  useEffect(() => {
    getCatalogApi().then((catalog) => {
      if (!catalog) return;
      const bySlug = Object.fromEntries(
        (catalog.products || []).map((item) => [item.slug, item.price]),
      );
      setPrices({
        Lanyard: bySlug["staff-lanyard"] ?? PRICES.Lanyard,
        "ID Card": bySlug["staff-id-new"] ?? PRICES["ID Card"],
        "ID Card Renewal":
          bySlug["staff-id-renewal"] ?? PRICES["ID Card Renewal"],
      });
    });
  }, []);

  const handlePay = async () => {
    if (
      !userEmail ||
      !userPhone ||
      prices["ID Card"] == 0 ||
      prices.Lanyard == 0 ||
      prices["ID Card Renewal"] == 0
    ) {
      alert(
        "Your email or phone number is missing from the records. Please contact the administrator.",
      );
      return;
    }

    setIsProcessing(true);
    try {
      const productDesc =
        product === "Lanyard" ? "Staff Lanyard" : `Staff ID Card (${cardMode})`;
      const paymentData = {
        amount: amount,
        email: userEmail,
        name: verifiedUser?.profile?.name || "Staff",
        phone: userPhone,
        idNumber: verifiedUser?.profile?.pfNumber || verifiedUser?.id,
        userType: "staff",
        productType: product === "Lanyard" ? "lanyard" : "id_card",
        cardMode: product === "ID Card" ? cardMode.toLowerCase() : null,
        description: `UI ${productDesc} - ${verifiedUser?.profile?.pfNumber}`,
      };

      const response = await initializeRemitaPayment(paymentData);

      if (response.success) {
        submitRemitaForm(response);
      } else {
        alert("Payment initialization failed. Please try again.");
      }
    } catch (error) {
      // console.error("Payment error:", error);
      alert(
        "An error occurred during payment initialization. Please try again.",
      );
    } finally {
      setIsProcessing(true);
    }
  };

  const logout = () => {
    clearVerifiedUser();
    navigate("/");
  };

  return (
    <section className="two-column">
      <article className="panel">
        <p className="eyebrow">Staff purchase</p>
        <h2>Lanyard and ID processing</h2>

        <div
          style={{
            marginBottom: "20px",
            padding: "16px",
            background: "#f6f8fc",
            borderRadius: "10px",
          }}
        >
          <h3 style={{ margin: "0 0 12px 0", color: "var(--ui-blue)" }}>
            Verified Staff Information
          </h3>
          <p style={{ margin: "4px 0" }}>
            <strong>Name:</strong> {verifiedUser?.profile?.name || "N/A"}
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>PF Number:</strong>{" "}
            {verifiedUser?.profile?.pfNumber || verifiedUser?.id}
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>Department:</strong>{" "}
            {verifiedUser?.profile?.department || "N/A"}
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>Designation:</strong>{" "}
            {verifiedUser?.profile?.designation || "N/A"}
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>Email:</strong> {userEmail || "Not provided"}
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>Phone:</strong> {userPhone || "Not provided"}
          </p>
        </div>

        <label>
          Purchase type
          <select
            value={product}
            onChange={(event) => setProduct(event.target.value)}
          >
            <option value="Lanyard">Lanyard</option>
            <option value="ID Card">ID Card</option>
          </select>
        </label>

        {product === "ID Card" && (
          <label>
            Card mode
            <select
              value={cardMode}
              onChange={(event) => setCardMode(event.target.value)}
            >
              <option>New</option>
              <option>Renewal</option>
            </select>
          </label>
        )}

        <div className="product-row">
          <span>Amount</span>
          <strong>
            {new Intl.NumberFormat("en-NG", {
              style: "currency",
              currency: "NGN",
              maximumFractionDigits: 0,
            }).format(amount)}
          </strong>
        </div>

        <button
          className="primary-action"
          onClick={handlePay}
          type="button"
          disabled={isProcessing}
        >
          {isProcessing ? "Processing..." : "Proceed to Pay with Remita"}
        </button>
        <button className="ghost-action" onClick={logout} type="button">
          Cancel
        </button>
      </article>

      <aside className="panel panel-soft success-panel">
        <h3>Payment Summary</h3>
        <p>
          <strong>Product:</strong>{" "}
          {product === "Lanyard"
            ? "Staff Lanyard"
            : `Staff ID Card (${cardMode})`}
        </p>
        <p>
          <strong>Amount:</strong> ₦{amount.toLocaleString()}
        </p>

        {paid && paymentReference ? (
          <div className="pickup-ticket">
            <span>Payment Status</span>
            <strong>Initialized</strong>
            <small>RRR: {paymentReference}</small>
            <small style={{ marginTop: "8px" }}>
              {product === "Lanyard"
                ? "Your lanyard will be ready for pickup after payment confirmation."
                : "Your ID card will be processed after payment confirmation."}
            </small>
          </div>
        ) : (
          <p style={{ marginTop: "16px", color: "var(--muted)" }}>
            Complete your payment through Remita secure payment gateway.
          </p>
        )}
      </aside>
    </section>
  );
}

export default StaffPurchasePage;
