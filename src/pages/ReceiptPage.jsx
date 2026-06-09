import { useEffect, useMemo, useState } from "react";
import Button from "../components/Button";
import { Link, useSearchParams } from "react-router-dom";
import { verifyRemitaPayment } from "../api/paymentApi";

const STATUS_CONTENT = {
  completed: {
    tone: "success",
    eyebrow: "Official receipt",
    title: "Payment receipt",
    message:
      "This receipt confirms that your Remita payment was completed successfully.",
  },
  failed: {
    tone: "danger",
    eyebrow: "Payment failed",
    title: "Payment was not completed",
    message:
      "This transaction was not successful. Use the details below when contacting support.",
  },
  cancelled: {
    tone: "warning",
    eyebrow: "Payment cancelled",
    title: "Payment was cancelled",
    message: "No successful payment was recorded for this transaction.",
  },
  pending: {
    tone: "pending",
    eyebrow: "Payment pending",
    title: "Payment is still pending",
    message:
      "The payment has not been fully confirmed. Refresh after a short while.",
  },
};

function formatAmount(value) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function resolveStatus(payload, fallback) {
  return (
    payload?.transaction?.paymentStatus ||
    payload?.paymentStatus ||
    payload?.status ||
    fallback ||
    "pending"
  );
}

export default function ReceiptPage() {
  const [searchParams] = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("rrr");
  const fallbackStatus = searchParams.get("status");
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(Boolean(reference));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!reference) {
      setError("No payment reference was supplied.");
      setLoading(false);
      return;
    }

    let ignore = false;

    async function loadReceipt() {
      setLoading(true);
      setError(null);

      try {
        const response = await verifyRemitaPayment(reference);
        if (!ignore) {
          setPayment(response);
        }
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setError("Unable to load this payment receipt.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadReceipt();

    return () => {
      ignore = true;
    };
  }, [reference]);

  const transaction = payment?.transaction || payment || {};
  const profile = transaction.profile || {};
  const remita = transaction.remita || {};
  const status = resolveStatus(payment, fallbackStatus);
  const content = STATUS_CONTENT[status] || STATUS_CONTENT.pending;
  const rrr = payment?.rrr || searchParams.get("rrr") || transaction.rrr;
  const statusCode =
    payment?.statusCode || searchParams.get("statusCode") || remita.statusCode;
  const errorCode =
    payment?.errorCode || searchParams.get("errorCode") || remita.errorCode;

  const receiptRows = useMemo(
    () => [
      ["Name", transaction.name || profile.name || "Not available"],
      [
        "ID number",
        transaction.idNumber || profile.idNumber || "Not available",
      ],
      ["Category", transaction.category || profile.userType || "Not available"],
      [
        "Product",
        transaction.product?.name || transaction.productType || "Not available",
      ],
      [
        "Amount",
        transaction.amount ? formatAmount(transaction.amount) : "Not available",
      ],
      ["Reference", transaction.transactionId || reference || "Not available"],
      ["RRR", rrr || "Not issued"],
      ["Status", status],
      ["Status code", statusCode || "Not available"],
      ["Error code", errorCode || "None"],
      [
        "Date",
        transaction.paidAt || transaction.purchaseDate || "Not available",
      ],
    ],
    [errorCode, profile, reference, rrr, status, statusCode, transaction],
  );

  if (loading) {
    return (
      <section className="payment-result-shell">
        <div className="payment-result-panel">
          <span className="result-mark pending" />
          <p className="eyebrow">Receipt</p>
          <h2>Loading payment receipt</h2>
          <p className="helper">Fetching the latest transaction details.</p>
          <div className="loading-spinner" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="payment-result-shell">
        <div className="payment-result-panel danger">
          <span className="result-mark danger">!</span>
          <p className="eyebrow">Receipt unavailable</p>
          <h2>We could not find this receipt</h2>
          <p className="helper">{error}</p>
          <Link className="secondary-action" to="/">
            Return home
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="payment-result-shell">
      <article className={`payment-result-panel ${content.tone}`}>
        <span className={`result-mark ${content.tone}`}>
          {content.tone === "success"
            ? "✓"
            : content.tone === "danger"
              ? "!"
              : ""}
        </span>
        <p className="eyebrow">{content.eyebrow}</p>
        <h2>{content.title}</h2>
        <p className="helper">{content.message}</p>

        <div className="receipt-paper">
          <div className="receipt-header">
            <div>
              <strong>University of Ibadan</strong>
              <span>Payment Portal</span>
            </div>
            <span
              className={`status-pill ${status === "completed" ? "approved" : "failed"}`}
            >
              {status}
            </span>
          </div>

          <div className="receipt-table">
            {receiptRows.map(([label, value]) => (
              <div className="receipt-line" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </div>

        {remita.statusMessage && (
          <p className="gateway-message">{remita.statusMessage}</p>
        )}

        <div className="inline-actions">
          <Button
            variant="secondary"
            className="secondary-action"
            type="button"
            onClick={() => window.print()}
          >
            Print receipt
          </Button>
          <Link className="ghost-action compact" to="/">
            Return home
          </Link>
        </div>
      </article>
    </section>
  );
}
