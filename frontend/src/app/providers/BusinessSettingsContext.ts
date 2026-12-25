import { createContext, useContext } from "react";
import { siteInfo } from "../../config/site";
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

export function usePublicContact() {
  const { business } = useBusinessSettings();
  const phone = business?.business_phone?.trim() || siteInfo.phone;
  const email = business?.business_email?.trim() || siteInfo.email;
  const number = phone.replace(/\s/g, "");
  return {
    phone, email,
    phoneHref: `tel:${/^9\d{9}$/.test(number) ? "+977" : ""}${number}`,
    emailHref: `mailto:${email}`,
  };
}
