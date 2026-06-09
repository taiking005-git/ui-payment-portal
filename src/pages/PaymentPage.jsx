import { useEffect, useMemo, useState } from "react";
import Button from "../components/Button";
import { Link, useSearchParams } from "react-router-dom";
import { verifyRemitaPayment } from "../api/paymentApi";

const RESULT_COPY = {
  completed: {
    label: "Payment confirmed",
    tone: "success",
    title: "Your payment was successful",
    message:
      "Your Remita payment has been confirmed and your request is now in the processing queue.",
  },
  failed: {
    label: "Payment failed",
    tone: "danger",
    title: "Payment could not be completed",
    message:
      "Remita returned a failed response. No successful payment was recorded for this request.",
  },
  cancelled: {
    label: "Payment cancelled",
    tone: "warning",
    title: "Payment was cancelled",
    message:
      "The payment session ended before confirmation. You can start a fresh payment when ready.",
  },
  pending: {
    label: "Payment pending",
    tone: "pending",
    title: "We are confirming your payment",
    message:
      "Remita has not returned a final payment status yet. You can refresh this page shortly.",
  },
};

function getTransaction(data) {
  return data?.transaction || data || {};
}

function getStatus(data, fallback) {
  return (
    data?.status ||
    data?.paymentStatus ||
    data?.transaction?.paymentStatus ||
    fallback ||
    "pending"
  );
}

function formatAmount(value) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("rrr");
  const redirectStatus = searchParams.get("status");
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

    async function verifyPayment() {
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
          setError("Unable to verify this payment at the moment.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    verifyPayment();

    return () => {
      ignore = true;
    };
  }, [reference]);

  const transaction = getTransaction(payment);
  const status = getStatus(payment, redirectStatus);
  const copy = RESULT_COPY[status] || RESULT_COPY.pending;
  const remita = transaction.remita || {};
  const statusCode =
    payment?.statusCode || searchParams.get("statusCode") || remita.statusCode;
  const errorCode =
    payment?.errorCode || searchParams.get("errorCode") || remita.errorCode;
  const rrr = payment?.rrr || searchParams.get("rrr") || transaction.rrr;

  const details = useMemo(
    () => [
      ["Reference", transaction.transactionId || reference],
      ["RRR", rrr || "Not issued"],
      [
        "Amount",
        transaction.amount ? formatAmount(transaction.amount) : "Not available",
      ],
      ["Status code", statusCode || "Not available"],
      [
        "Gateway code",
        payment?.gatewayCode || remita.gatewayCode || "Not available",
      ],
      ["Error code", errorCode || "None"],
    ],
    [errorCode, payment, reference, remita, rrr, statusCode, transaction],
  );

  if (loading) {
    return (
      <section className="payment-result-shell">
        <div className="payment-result-panel">
          <span className="result-mark pending" />
          <p className="eyebrow">Payment processing</p>
          <h2>Checking Remita status</h2>
          <p className="helper">
            Please wait while we confirm the latest payment status for this
            transaction.
          </p>
          <div className="loading-spinner" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="payment-result-shell">
        <div className="payment-result-panel">
          <span className="result-mark danger">!</span>
          <p className="eyebrow">Payment lookup</p>
          <h2>We could not load this payment</h2>
          <p className="helper">{error}</p>
          <div className="inline-actions">
            <Link className="secondary-action" to="/">
              Return home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="payment-result-shell">
      <article className={`payment-result-panel ${copy.tone}`}>
        <span className={`result-mark ${copy.tone}`}>
          {copy.tone === "success" ? "✓" : copy.tone === "danger" ? "!" : ""}
        </span>
        <p className="eyebrow">{copy.label}</p>
        <h2>{copy.title}</h2>
        <p className="helper">{copy.message}</p>

        <div className="receipt-grid">
          {details.map(([label, value]) => (
            <div className="receipt-item" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        {remita.statusMessage && (
          <p className="gateway-message">{remita.statusMessage}</p>
        )}

        <div className="inline-actions">
          {status === "completed" && (
            <Link
              className="secondary-action"
              to={`/payment/receipt?reference=${encodeURIComponent(reference)}`}
            >
              View receipt
            </Link>
          )}
          {status !== "completed" && (
            <Link className="secondary-action" to="/">
              Start again
            </Link>
          )}
          <Button
            variant="secondary"
            className="ghost-action compact"
            type="button"
            onClick={() => window.location.reload()}
          >
            Refresh status
          </Button>
        </div>
      </article>
    </section>
  );
}
