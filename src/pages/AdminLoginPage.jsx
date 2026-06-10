import { useEffect, useState } from "react";
import Button from "../components/Button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isSuperAdmin } from "../utils/adminAccess";

function AdminLoginPage() {
  const navigate = useNavigate();
  const { adminLogin, isAdminLoggedIn, currentAdmin } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAdminLoggedIn) {
      navigate(
        isSuperAdmin(currentAdmin) ? "/admin/dashboard" : "/admin/pickups",
        { replace: true },
      );
    }
  }, [currentAdmin, isAdminLoggedIn, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password");
      return;
    }

    setIsLoading(true);
    try {
      const auth = await adminLogin(username, password);
      if (auth) {
        navigate(isSuperAdmin(auth.admin) ? "/admin/dashboard" : "/admin/pickups");
      } else {
        setError("Invalid username or password");
      }
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <article className="panel single-panel">
      <p className="eyebrow">Super Admin Access</p>
      <h2>Admin Login</h2>
      <p>Enter your admin credentials to access the dashboard</p>

      <form onSubmit={handleSubmit} className="stack-form">
        <label>
          Username
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter username"
            disabled={isLoading}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            disabled={isLoading}
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <Button
          variant="primary"
          className="primary-action"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Logging in..." : "Login"}
        </Button>
      </form>
    </article>
  );
}

export default AdminLoginPage;
