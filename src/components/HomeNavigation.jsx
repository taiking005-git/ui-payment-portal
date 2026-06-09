import { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

function HomeNavigation({ query, onQueryChange }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

  return (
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
          <button
            className="portal-menu-toggle"
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
            aria-controls="home-navigation-panel"
            onClick={() => setIsMenuOpen((current) => !current)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {isMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>

        <div
          className={`portal-nav-panel${isMenuOpen ? " is-open" : ""}`}
          id="home-navigation-panel"
        >
          <div className="portal-nav-links">
            <a className="active" href="#home" onClick={closeMenu}>
              Home
            </a>
            <a href="#products" onClick={closeMenu}>
              Products
            </a>
            {/* <a href="#orders" onClick={closeMenu}>
              My Orders
            </a> */}
            {/* <a href="#support" onClick={closeMenu}>
              Support
            </a> */}
          </div>

          <label className="portal-search">
            <span className="material-symbols-outlined" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              placeholder="Search products..."
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </label>
        </div>
      </div>
    </nav>
  );
}

export default HomeNavigation;
