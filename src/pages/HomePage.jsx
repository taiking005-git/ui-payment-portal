import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCatalog } from "../context/CatalogContext";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function getPurchaseLabel(category) {
  if (category === "student") return "Student Purchase";
  if (category === "staff") return "Staff Purchase";
  return "Purchase Now";
}

function getVerifyRoute(category) {
  return `/verify/${category === "both" ? "student" : category}`;
}

function HomePage() {
  const { products, isLoading, error } = useCatalog();
  const { isAdminLoggedIn } = useAuth();
  const availableCustomProducts = (products || []).filter(
    (product) => product.available === true,
  );

  return (
    <section className="landing academy-home">
      <div className="landing-hero academy-hero">
        <div className="academy-hero-content">
          <p className="eyebrow academy-kicker">University of Ibadan</p>
          <h1>Identity Products Portal</h1>
          <p className="academy-subtitle">
            Verified access for student and staff identity purchases.
          </p>
          <div className="academy-hero-meta" aria-label="Portal assurances">
            <span>Official records</span>
            <span>Remita payment</span>
            <span>Campus collection</span>
          </div>
        </div>

        <div className="hero-actions academy-admin-actions">
          {isAdminLoggedIn ? (
            <Link className="academy-admin-link" to="/admin/dashboard">
              Admin Dashboard
            </Link>
          ) : (
            <Link className="academy-admin-link" to="/admin/login">
              Login
            </Link>
          )}
        </div>
      </div>

      <div className="section-heading">
        <p className="eyebrow">Available products</p>
        <h2>Select an identity service</h2>
      </div>

      <div className="landing-options">
        {isLoading && (
          <div className="loading-state">
            <div className="loading-spinner" />
            <p>Loading products...</p>
          </div>
        )}

        {error && <p className="home-state home-state-error">Error: {error}</p>}

        {!isLoading && !error && availableCustomProducts.length === 0 && (
          <p className="home-state">No products available</p>
        )}

        {!isLoading &&
          !error &&
          availableCustomProducts.map((product, index) => (
            <article key={product.id} className="service-card">
              <div className="service-card-header">
                <span className="service-code">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="service-badge">{product.category}</span>
              </div>
              <h3>{product.name}</h3>
              <p>
                {product.description ||
                  `Purchase ${product.name} for ${
                    product.category === "both"
                      ? "students and staff"
                      : product.category
                  }.`}
              </p>
              <strong className="service-price">
                {formatCurrency(product.price)}
              </strong>
              <Link
                className="service-action"
                to={getVerifyRoute(product.category)}
              >
                {getPurchaseLabel(product.category)}
              </Link>
            </article>
          ))}
      </div>
    </section>
  );
}

export default HomePage;
