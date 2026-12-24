import { scheduleLoad } from '../../utils/scheduleLoad'
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { api } from "../../lib/api";

import { BusinessSettingsContext, type BusinessInformation } from "./BusinessSettingsContext";

interface PublicBusinessSettingsResponse {
  success: boolean;
  business: BusinessInformation;
}

interface BusinessSettingsProviderProps {
  children: ReactNode;
}

export function BusinessSettingsProvider({
  children,
}: BusinessSettingsProviderProps) {
  const [business, setBusiness] = useState<BusinessInformation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshBusiness = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<PublicBusinessSettingsResponse>(
        "/settings/public"
      );

      if (!response.data.success) {
        throw new Error("Unable to load business information");
      }

      setBusiness(response.data.business);
    } catch (error) {
      console.error("Failed to load business information:", error);
      setError("Unable to load business information.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Update the shared business information after a successful settings save.
  const updateBusiness = useCallback((information: BusinessInformation) => {
    setBusiness(information);
    setError(null);
  }, []);

  useEffect(() => {
    return scheduleLoad(refreshBusiness);
  }, [refreshBusiness]);

  return (
    <BusinessSettingsContext.Provider
      value={{
        business,
        loading,
        error,
        refreshBusiness,
        updateBusiness,
      }}
    >
      {children}
    </BusinessSettingsContext.Provider>
  );
}
