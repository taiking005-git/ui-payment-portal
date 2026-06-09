import { useEffect, useMemo, useState } from "react";
import Button from "./Button";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  continueRemitaPayment,
  initializeRemitaPayment,
} from "../api/paymentApi";
import { getCatalogApi } from "../api/catalogApi";
import { useAuth } from "../context/AuthContext";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function getProductSlug(product, cardMode) {
  if (!product?.cardModes?.length) {
    return product?.slug;
  }

  return (
    product.cardModes.find((mode) => mode.value === cardMode)?.slug ||
    product.cardModes[0].slug
  );
}

function getCardModeValue(product, cardMode) {
  if (!product?.cardModes?.length) {
    return null;
  }

  return (
    product.cardModes.find((mode) => mode.value === cardMode)?.paymentValue ||
    cardMode.toLowerCase()
  );
}

function findSelectionBySlug(products, slug) {
  if (!slug) return null;

  for (const product of products) {
    if (product.slug === slug) {
      return {
        productKey: product.key,
        cardMode: product.cardModes?.[0]?.value || "",
      };
    }

    const mode = product.cardModes?.find((item) => item.slug === slug);
    if (mode) {
      return {
        productKey: product.key,
        cardMode: mode.value,
      };
    }
  }

  return null;
}

function toCatalogProductConfig(product) {
  return {
    key: product.slug,
    label: product.name,
    summaryLabel: product.name,
    slug: product.slug,
    productType: product.productType || product.type || product.slug,
    pickupNote:
      product.pickupNote ||
      "Your purchase will be processed after payment confirmation.",
  };
}

function VerifiedUserCard({ title, fields }) {
  return (
    <div className="verified-card">
      <h3>{title}</h3>
      {fields.map((field) => (
        <p key={field.label}>
          <strong>{field.label}:</strong> {field.value || "N/A"}
        </p>
      ))}
    </div>
  );
}

function PurchaseFlow({
  eyebrow,
  title,
  userType,
  fallbackName,
  idField,
  idLabel,
  profileFields = [],
  products,
  includePickupPoint = true,
  defaultPickupPoint = "",
  buildDescription,
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { verifiedUser, clearVerifiedUser } = useAuth();
  const firstProduct = products[0];
  const firstCardMode = firstProduct?.cardModes?.[0]?.value || "";
  const selectedProductSlug = searchParams.get("product");
  const initialSelection = findSelectionBySlug(products, selectedProductSlug);
  const [selectedProductKey, setSelectedProductKey] = useState(
    initialSelection?.productKey || firstProduct.key,
  );
  const [cardMode, setCardMode] = useState(
    initialSelection?.cardMode || firstCardMode,
  );
  const [prices, setPrices] = useState({});
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [pickupPoint, setPickupPoint] = useState(defaultPickupPoint);
  const [pickupPoints, setPickupPoints] = useState([]);
  const [paid, setPaid] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentReference, setPaymentReference] = useState("");
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");

  const profile = verifiedUser?.profile || {};
  const idNumber = profile[idField] || verifiedUser?.id || "";
  const userEmail = profile.email || "";
  const userPhone = profile.phone || "";

  const purchaseProducts = useMemo(() => {
    const selection = findSelectionBySlug(products, selectedProductSlug);
    if (selection || !selectedProductSlug) {
      return products;
    }

    const catalogProduct = catalogProducts.find(
      (product) => product.slug === selectedProductSlug,
    );

    if (!catalogProduct) {
      return products;
    }

    return [...products, toCatalogProductConfig(catalogProduct)];
  }, [catalogProducts, products, selectedProductSlug]);

  const selectedProduct = useMemo(
    () =>
      purchaseProducts.find((product) => product.key === selectedProductKey) ||
      firstProduct,
    [firstProduct, purchaseProducts, selectedProductKey],
  );

  const selectedSlug = getProductSlug(selectedProduct, cardMode);
  const amount = prices[selectedSlug] ?? 0;
  const hasValidAmount = Number(amount) > 0;
  const hasPickupPoint = !includePickupPoint || Boolean(pickupPoint);
  const priceError =
    !isCatalogLoading && !catalogError && !hasValidAmount
      ? "The selected product price is unavailable. Please contact the administrator."
      : "";
  const pickupOptions =
    pickupPoints.length || !defaultPickupPoint
      ? pickupPoints
      : [defaultPickupPoint];
  const canPay =
    !isCatalogLoading &&
    !isProcessing &&
    !catalogError &&
    !priceError &&
    hasValidAmount &&
    hasPickupPoint;

  useEffect(() => {
    const loadCatalog = async () => {
      setIsCatalogLoading(true);
      setCatalogError("");

      try {
        const catalog = await getCatalogApi();

        if (!catalog) {
          setCatalogError("Purchase details could not be loaded.");
          return;
        }

        const bySlug = Object.fromEntries(
          (catalog.products || []).map((item) => [item.slug, item.price]),
        );
        setPrices(bySlug);
        setCatalogProducts(catalog.products || []);

        if (includePickupPoint) {
          const points =
            catalog.pickupPoints?.map((point) => point.name).filter(Boolean) ||
            [];
          setPickupPoints(points);

          if (points.length) {
            setPickupPoint(points[0]);
          } else if (!defaultPickupPoint) {
            setCatalogError("No pickup point is available.");
          }
        }
      } catch (error) {
        setCatalogError("Purchase details could not be loaded.");
      } finally {
        setIsCatalogLoading(false);
      }
    };

    loadCatalog();
  }, [defaultPickupPoint, includePickupPoint]);

  useEffect(() => {
    const selection = findSelectionBySlug(purchaseProducts, selectedProductSlug);
    if (!selection) return;

    setSelectedProductKey(selection.productKey);
    setCardMode(selection.cardMode);
  }, [purchaseProducts, selectedProductSlug]);

  useEffect(() => {
    if (!selectedProduct?.cardModes?.length) {
      setCardMode("");
      return;
    }

    const hasCurrentMode = selectedProduct.cardModes.some(
      (mode) => mode.value === cardMode,
    );

    if (!hasCurrentMode) {
      setCardMode(selectedProduct.cardModes[0].value);
    }
  }, [cardMode, selectedProduct]);

  const handlePay = async () => {
    setPaymentError("");
    setPaymentMessage("");
    setPaid(false);
    setPaymentReference("");

    if (!userEmail || !userPhone) {
      setPaymentError(
        "Your email or phone number is missing from the records. Please contact the administrator.",
      );
      return;
    }

    if (!hasValidAmount) {
      setPaymentError(
        "The selected product price is unavailable. Please contact the administrator.",
      );
      return;
    }

    if (!hasPickupPoint) {
      setPaymentError("Please select a pickup point before continuing.");
      return;
    }

    setIsProcessing(true);

    try {
      const summaryLabel = selectedProduct.cardModes?.length
        ? `${selectedProduct.summaryLabel || selectedProduct.label} (${cardMode})`
        : selectedProduct.summaryLabel || selectedProduct.label;
      const paymentData = {
        amount,
        email: userEmail,
        name: profile.name || fallbackName,
        phone: userPhone,
        idNumber,
        userType,
        productType: selectedProduct.productType,
        cardMode: getCardModeValue(selectedProduct, cardMode),
        description: buildDescription({ summaryLabel, idNumber, profile }),
      };

      if (includePickupPoint) {
        paymentData.pickupPoint = pickupPoint;
      }

      const response = await initializeRemitaPayment(paymentData);

      if (!response.success) {
        setPaymentError(
          response.message ||
            "Payment initialization failed. Please try again.",
        );
        return;
      }

      setPaymentReference(response.transactionId || "");

      if (!continueRemitaPayment(response)) {
        setPaid(true);
        setPaymentMessage(
          response.transactionId
            ? `Payment initialized. TransactionID: ${response.transactionId}`
            : "Payment initialized successfully.",
        );
      }
    } catch (error) {
      setPaymentError(
        "An error occurred during payment initialization. Please try again.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const logout = () => {
    clearVerifiedUser();
    navigate("/");
  };

  const verifiedFields = [
    { label: "Name", value: profile.name },
    { label: idLabel, value: idNumber },
    ...profileFields.map((field) => ({
      label: field.label,
      value: profile[field.key],
    })),
    { label: "Email", value: userEmail || "Not provided" },
    { label: "Phone", value: userPhone || "Not provided" },
  ];

  const summaryProduct = selectedProduct.cardModes?.length
    ? `${selectedProduct.summaryLabel || selectedProduct.label} (${cardMode})`
    : selectedProduct.summaryLabel || selectedProduct.label;

  return (
    <section className="two-column">
      {isCatalogLoading ? (
        <div className="loading-state">
          <div className="loading-spinner" />
          <p>Loading purchase details...</p>
        </div>
      ) : (
        <>
          <article className="panel">
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>

            <VerifiedUserCard
              title={`Verified ${fallbackName} Information`}
              fields={verifiedFields}
            />

            {catalogError && <p className="form-error">{catalogError}</p>}
            {priceError && <p className="form-error">{priceError}</p>}
            {paymentError && <p className="form-error">{paymentError}</p>}
            {paymentMessage && <p className="form-success">{paymentMessage}</p>}

            {purchaseProducts.length > 1 && (
              <label>
                Purchase type
                <select
                  value={selectedProductKey}
                  onChange={(event) =>
                    setSelectedProductKey(event.target.value)
                  }
                >
                  {purchaseProducts.map((product) => (
                    <option key={product.key} value={product.key}>
                      {product.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {selectedProduct.cardModes?.length > 0 && (
              <label>
                Card mode
                <select
                  value={cardMode}
                  onChange={(event) => setCardMode(event.target.value)}
                >
                  {selectedProduct.cardModes.map((mode) => (
                    <option key={mode.value} value={mode.value}>
                      {mode.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="product-row">
              <span>Amount</span>
              <strong>{formatCurrency(amount)}</strong>
            </div>

            {includePickupPoint && (
              <label>
                Pickup point
                <select
                  value={pickupPoint}
                  onChange={(event) => setPickupPoint(event.target.value)}
                  id="pickupPoint"
                >
                  {pickupOptions.map((point) => (
                    <option key={point}>{point}</option>
                  ))}
                </select>
              </label>
            )}

            <Button
              variant="primary"
              className="primary-action"
              onClick={handlePay}
              type="button"
              disabled={!canPay}
            >
              {isProcessing ? "Processing..." : "Proceed to Pay with Remita"}
            </Button>
            <Button
              variant="secondary"
              className="ghost-action"
              onClick={logout}
              type="button"
            >
              Cancel
            </Button>
          </article>

          <aside className="panel panel-soft success-panel">
            <h3>Payment Summary</h3>
            <p>
              <strong>Product:</strong> {summaryProduct}
            </p>
            <p>
              <strong>Amount:</strong> {formatCurrency(amount)}
            </p>
            {includePickupPoint && (
              <p>
                <strong>Pickup:</strong> {pickupPoint || "N/A"}
              </p>
            )}

            {paid && paymentReference ? (
              <div className="pickup-ticket">
                <span>Payment Status</span>
                <strong>Initialized</strong>
                <small>RRR: {paymentReference}</small>
                <small style={{ marginTop: "8px" }}>
                  {selectedProduct.pickupNote ||
                    "Your purchase will be processed after payment confirmation."}
                </small>
              </div>
            ) : (
              <p style={{ marginTop: "16px", color: "var(--muted)" }}>
                Complete your payment through Remita secure payment gateway.
              </p>
            )}
          </aside>
        </>
      )}
    </section>
  );
}

export default PurchaseFlow;
