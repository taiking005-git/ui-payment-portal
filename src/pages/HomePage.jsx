import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCatalog } from "../context/CatalogContext";

function HomePage() {
  const { products, isLoading, error } = useCatalog();
  const { isAdminLoggedIn } = useAuth();

  // Filter available custom products by category
  const availableCustomProducts = (products || []).filter(
    (p) => p.available === true,
  );

  return (
    <section className="landing landing-fit">
      <div className="landing-hero">
        <p className="eyebrow">Identity products portal</p>
        <h1>Student and Staff Identity Purchase Access</h1>
        <p>Please select appropriate products for purchase</p>
        <div className="hero-actions">
          {isAdminLoggedIn ? (
            <Link className="secondary-action hero-btn" to="/admin/dashboard">
              Admin Dashboard
            </Link>
          ) : (
            <Link className="secondary-action hero-btn" to="/admin/login">
              Login
            </Link>
          )}
        </div>
      </div>

      <div className="landing-options">
        {/* Show loading state */}
        {isLoading && (
          <div className="loading-state">
            <div className="loading-spinner" />
            <p>Loading products...</p>
          </div>
        )}

        {/* Show error state */}
        {error && (
          <p style={{ textAlign: "center", padding: "2rem", color: "red" }}>
            Error: {error}
          </p>
        )}

        {/* Display Custom Products */}
        {!isLoading && !error && availableCustomProducts.length === 0 && (
          <p style={{ textAlign: "center", padding: "2rem" }}>
            No products available
          </p>
        )}

        {!isLoading &&
          !error &&
          availableCustomProducts.map((product, index) => (
            <article key={product.id} className="service-card">
              <span className="service-code">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h2>{product.name}</h2>
              <p>
                {product.description ||
                  `Purchase ${product.name} for ${product.category === "both" ? "students and staff" : product.category}.`}
              </p>
              <p
                style={{
                  fontWeight: 700,
                  color: "var(--ui-blue)",
                  marginTop: "8px",
                }}
              >
                ₦{product.price.toLocaleString()}
              </p>
              <Link
                className="text-action"
                to={`/verify/${product.category === "both" ? "student" : product.category}`}
              >
                {product.category === "student"
                  ? "Student Purchase"
                  : product.category === "staff"
                    ? "Staff Purchase"
                    : "Purchase Now"}
              </Link>
            </article>
          ))}
      </div>
    </section>
  );
}

export default HomePage;
