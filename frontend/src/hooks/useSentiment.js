import { useState, useEffect, useCallback } from "react";
import { getOverview } from "../api.js";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export function useSentiment() {
  const [overview, setOverview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const data = await getOverview();
      setOverview(data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Failed to load sentiment data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refresh]);

  return { overview, loading, error, lastUpdated, refresh };
}
