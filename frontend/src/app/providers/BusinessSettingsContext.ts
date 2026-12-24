import { createContext, useContext } from "react";
export interface BusinessInformation {
  business_name: string;
  business_email: string;
  business_phone: string;
  business_address: string;
}

interface BusinessSettingsContextType {
  business: BusinessInformation | null;
  loading: boolean;
  error: string | null;
  refreshBusiness: () => Promise<void>;
  updateBusiness: (information: BusinessInformation) => void;
}

export const BusinessSettingsContext =
  createContext<BusinessSettingsContextType | undefined>(undefined);

export function useBusinessSettings() {
  const context = useContext(BusinessSettingsContext);

  if (!context) {
    throw new Error(
      "useBusinessSettings must be used inside BusinessSettingsProvider"
    );
  }

  return context;
}
