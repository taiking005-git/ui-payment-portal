import {
  Children,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { read, utils } from "xlsx";
import { isBackendEnabled } from "../api/config";
import { getCatalogApi } from "../api/catalogApi";

const CatalogContext = createContext();

export const CatalogProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [pickupPoints, setPickupPoints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Centralized function to fetch or refresh catalog data
  const loadCatalog = async () => {
    try {
      setIsLoading(true);
      const data = await getCatalogApi();

      //   console.log("Catalog API response:", data);

      if (!data) {
        setError("No catalog data received from API");
        setProducts([]);
        setPickupPoints([]);
        return;
      }

      setProducts(data.products || []);
      setPickupPoints(data.pickupPoints || []);
      setError(null);
    } catch (err) {
      console.error("Catalog fetch error:", err);
      setError(err.message || "Failed to load products");
      setProducts([]);
      setPickupPoints([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  return (
    <CatalogContext.Provider
      value={{
        products,
        pickupPoints,
        isLoading,
        error,
        refreshCatalog: loadCatalog,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

// Custom hook for clean, readable imports in your components
export const useCatalog = () => {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used within a CatalogProvider");
  }
  return context;
};
