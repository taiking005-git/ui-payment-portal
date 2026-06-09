import { useState } from "react";
import Button from "../components/Button";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function VerifyPage() {
  const { role } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyIdentity } = useAuth();
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const isStudent = role === "student";
  const isStaff = role === "staff";

  if (!isStudent && !isStaff) {
    return (
      <section className="panel single-panel">
        <h2>Role not found</h2>
        <p>Please choose Student or Staff from the home page.</p>
        <Link className="ghost-action" to="/">
          Back home
        </Link>
      </section>
    );
  }

  const roleName = isStudent ? "Student" : "Staff";
  const idLabel = isStudent ? "Matric Number" : "PF Number";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!inputValue.trim()) {
      setError(`${idLabel} is required.`);
      return;
    }

    setIsProcessing(true);
    try {
      const verified = await verifyIdentity(role, inputValue);
      if (!verified) {
        setError(`${idLabel} was not found in our records.`);
        return;
      }

      navigate(
        `${isStudent ? "/purchase/student" : "/purchase/staff"}${location.search}`,
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <article className="panel single-panel">
      <p className="eyebrow">{roleName} verification</p>
      <h2>Verify before purchase access</h2>
      <p>
        Only staff and Students of the institution with matric number or PF
        number are allowed to purchase.
      </p>

      <form onSubmit={handleSubmit} className="stack-form">
        <label>
          {idLabel}
          <input
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder={isStudent ? "e.g. 220123" : "e.g. UI/PF/09421"}
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <Button
          variant="primary"
          className=""
          type="submit"
          disabled={isProcessing}
        >
          {isProcessing ? "Verifying..." : "Verify and Continue"}
        </Button>
      </form>
    </article>
  );
}

export default VerifyPage;
