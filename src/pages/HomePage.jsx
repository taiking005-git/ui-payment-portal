import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { useCatalog } from "../context/CatalogContext";
import logo from "../assets/logo.png";
import staff from "../assets/products/staff.png";
import student from "../assets/products/student.png";
import combo from "../assets/products/combo.png";
import combo2 from "../assets/products/combo2.png";

const PRODUCT_ASSETS = {
  "student-lanyard": {
    image: combo2,
    alt: "Student lanyard product",
  },
  "staff-lanyard": {
    image: combo,
    alt: "Staff lanyard product",
  },
  "staff-id-new": {
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBiKvIotzEESM0EtFTTtqk46Q5JCUbUOMuL5esLqSKgiAcPhc20PhNjkSfxmgHxfS66wbeTybHGfcDi9uuHHUKbofSCqYNv3fqC0GDKctSE7QUz8kqJaGZqak7pbr8YU9M_3Z0y45TPS-kRD93oAczHXHNmuQxHYaidbjoAIhq18BxY8_Bdg0N-qpYY5T6sKq41Ub8NI__P4E-xsMsZ-fEYxGmqY4NIadjP60MN77RKNs6_0_y2padJDv1da1u7QJu3svcbd2KOeKc",
    alt: "Staff ID card product",
  },
  "staff-id-renewal": {
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDKIFbfqHPlmax8Zni3mi2ZhtuaFti2a4qSRIeXBBm1BQpPk6ByArRSffJC3_y9rRmmqfDIse3kvem0ncFYx7EigZWs5u9vruRXH8JG0-JxXIW77An2gcUQK0LoqzvgKYD9ClxFuxK-ARVtgiMtPf5xoMnf4VfNq7z_vh_4aAPL8uZ23EeUZ1Yv8BgpTBWyBHm90YHuAZk5zbXgfg5GjVfMiDIsWXQBWtciBBHXxKwPQstuPhNXQi1nhucHG_Dwd1JaWnH7N0CIo4Y",
    alt: "Staff ID card renewal",
  },
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function getPurchaseLabel(category) {
  if (category === "student") return "Student Purchase";
  if (category === "staff") return "Staff Purchase";
  return "Purchase";
}

function getVerifyRoute(category) {
  return `/verify/${category === "both" ? "student" : category}`;
}

function getProductAsset(product) {
  return (
    PRODUCT_ASSETS[product.slug] || {
      image: "/src/assets/heroimage.jpg",
      alt: product.name,
    }
  );
}

function HomePage() {
  const { products, isLoading, error } = useCatalog();
  const { isAdminLoggedIn } = useAuth();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const availableProducts = useMemo(() => {
    return (products || [])
      .filter((product) => product.available === true)
      .filter((product) => {
        const matchesCategory =
          category === "all" ||
          product.category === category ||
          product.category === "both";
        const haystack = `${product.name} ${product.description || ""} ${
          product.category
        }`.toLowerCase();
        return matchesCategory && haystack.includes(query.toLowerCase());
      });
  }, [category, products, query]);

  return (
    <div className="portal-home">
      <nav className="portal-nav" aria-label="Primary navigation">
        <div className="portal-container portal-nav-inner">
          <div className="portal-brand-row">
            <Link className="portal-brand" to="/">
              <img
                src={logo}
                alt="ui logo"
                style={{ width: "42px", height: "50px" }}
              />
            </Link>
            <div className="portal-nav-links">
              <a className="active" href="#home">
                Home
              </a>
              <a href="#products">Products</a>
              <a href="#orders">My Orders</a>
              <a href="#support">Support</a>
            </div>
          </div>

          <div className="portal-nav-actions">
            <label className="portal-search">
              <span className="material-symbols-outlined" aria-hidden="true">
                search
              </span>
              <input
                type="search"
                placeholder="Search products..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            {/* {isAdminLoggedIn ? (
              <Link className="btn btn--secondary" to="/admin/dashboard">
                Admin Dashboard
              </Link>
            ) : (
              <Link className="btn btn--primary" to="/admin/login">
                Login
              </Link>
            )} */}
          </div>
        </div>
      </nav>

      <section id="home" className="portal-hero">
        <div className="portal-hero-bg" />
        <div className="portal-hero-overlay" />
        <div className="portal-container portal-hero-content">
          <div className="portal-hero-copy">
            <span className="portal-hero-badge">Official Identity Portal</span>
            <h1>Student and Staff Identity Purchase Access</h1>
            <p>
              Please select appropriate products for purchase. Ensure your
              biometric data is up to date before proceeding with renewal
              requests.
            </p>
            <div className="portal-hero-actions">
              {/* <Link
                className="btn btn--gold"
                to={isAdminLoggedIn ? "/admin/dashboard" : "/admin/login"}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  dashboard
                </span>
                {isAdminLoggedIn ? "Admin Dashboard" : "Login"}
              </Link>
              <a className="btn btn--hero-ghost" href="#support">
                View Guide
              </a> */}
            </div>
          </div>
        </div>
      </section>

      <section id="products" className="portal-products portal-container">
        <div className="portal-section-head">
          <div>
            <h2>Identity Products</h2>
            <p>Secure access to University ID accessories and documents.</p>
          </div>
          <div className="portal-filter-group" aria-label="Product filters">
            {["all", "staff", "student"].map((item) => (
              <Button
                key={item}
                variant={category === item ? "primary" : "secondary"}
                className="portal-filter-btn"
                onClick={() => setCategory(item)}
              >
                {item === "all" ? "All Items" : item}
              </Button>
            ))}
          </div>
        </div>

        <div className="portal-product-grid">
          {isLoading && (
            <div className="loading-state">
              <div className="loading-spinner" />
              <p>Loading products...</p>
            </div>
          )}

          {error && (
            <p className="home-state home-state-error">Error: {error}</p>
          )}

          {!isLoading && !error && availableProducts.length === 0 && (
            <p className="home-state">No products available</p>
          )}

          {!isLoading &&
            !error &&
            availableProducts.map((product) => {
              const asset = getProductAsset(product);

              return (
                <article key={product.id} className="portal-product-card">
                  <div className="portal-product-media">
                    <img src={asset.image} alt={asset.alt} />
                    <span className="portal-product-badge">
                      {product.category}
                    </span>
                  </div>
                  <div className="portal-product-body">
                    <h3>{product.name}</h3>
                    <p>
                      {product.description ||
                        `Purchase ${product.name} for ${
                          product.category === "both"
                            ? "students and staff"
                            : product.category
                        }.`}
                    </p>
                    <div className="portal-product-footer">
                      <span>{formatCurrency(product.price)}</span>
                      <Link
                        className="btn btn--primary portal-purchase-btn"
                        to={getVerifyRoute(product.category)}
                      >
                        {getPurchaseLabel(product.category)}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      </section>

      <section id="support" className="portal-info-band">
        <div className="portal-container portal-info-grid">
          <article className="portal-info-item">
            <span className="material-symbols-outlined" aria-hidden="true">
              security
            </span>
            <div>
              <h4>Secure Transaction</h4>
              <p>
                All payments are encrypted and processed through official
                university channels.
              </p>
            </div>
          </article>
          <article className="portal-info-item">
            <span className="material-symbols-outlined gold" aria-hidden="true">
              badge
            </span>
            <div>
              <h4>Quick Processing</h4>
              <p>
                ID cards are typically ready for collection within 3-5 working
                days of purchase.
              </p>
            </div>
          </article>
          <article className="portal-info-item">
            <span className="material-symbols-outlined" aria-hidden="true">
              support_agent
            </span>
            <div>
              <h4>Direct Support</h4>
              <p>
                Encountering issues? Contact the Identity Management Office for
                assistance.
              </p>
            </div>
          </article>
        </div>
      </section>

      <footer id="orders" className="portal-footer">
        <div className="portal-container portal-footer-inner">
          <div>
            <strong>UI Identity Portal</strong>
            <span>© 2026 University of Ibadan. All rights reserved.</span>
          </div>
          <nav aria-label="Footer navigation">
            <a href="#home">Privacy Policy</a>
            <a href="#home">Terms of Service</a>
            <a href="#support">Contact Support</a>
            <a href="#support">Identity Management Office</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
