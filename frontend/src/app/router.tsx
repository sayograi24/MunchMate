import { createBrowserRouter, Navigate } from "react-router-dom";

import PublicLayout from "../components/layout/PublicLayout";
import LoadingSpinner from "../components/ui/LoadingSpinner";

//Public Pages
import HomePage from "../features/public/home/HomePage";
import AboutPage from '../features/public/about/AboutPage';
import MachineCatalogPage from "../features/public/machine-catalog/MachineCatalogPage";
import MachineDetailsPage from "../features/public/machine-details/MachineDetailsPage";
import ContactPage from "../features/public/contact/ContactPage";
import EnquiryPage from "../features/public/enquiries/EnquiryPage";
import NotFoundPage from "../features/public/not-found/NotFoundPage";
import PrivacyPage from "../features/public/legal/PrivacyPage";
import TermsPage from "../features/public/legal/TermsPage";

//Authentication
import ProtectedRoute from "../features/auth/components/ProtectedRoute";
import LoginPage from "../features/auth/login/LoginPage";
import RegisterPage from "../features/auth/register/RegisterPage";

function PortalLoading() {
  return <div className="grid min-h-screen place-items-center bg-surface"><LoadingSpinner label="Loading portal" /></div>;
}

export const router = createBrowserRouter([
  { path: "/admin/login", element: <LoginPage key="admin" portal="admin" /> },
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/machines", element: <MachineCatalogPage /> },
      {
        path: "/machines/:machineId",
        element: <MachineDetailsPage />,
      },
      { path: "/contact", element: <ContactPage /> },
      { path: "/enquiries/new", element: <EnquiryPage />,},
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/terms", element: <TermsPage /> },
    ],
  },
  {
    element: <ProtectedRoute requiredRole="Customer"/>,
    HydrateFallback: PortalLoading,
    children: [
      {
        path: "/customer",
        lazy: async () => ({ Component: (await import('../components/layout/CustomerLayout')).default }),
        children: [
          { index: true, lazy: async () => ({ Component: (await import('../features/customer/dashboard/DashboardPage')).default }) },
          
          { path: "enquiries", lazy: async () => ({ Component: (await import('../features/customer/enquiries/MyEnquiryPage')).default }) },
          { path: "enquiries/:id", lazy: async () => ({ Component: (await import('../features/customer/enquiries/MyEnquiryDetailsPage')).default }) },

          {path: "quotations", lazy: async () => ({ Component: (await import('../features/customer/quotations/MyQuotationsPage')).default }) },
          { path: "quotations/:id", lazy: async () => ({ Component: (await import('../features/customer/quotations/MyQuotationDetailsPage')).default }) },
          
          { path: 'orders/*', element: <Navigate to="/customer/quotations" replace /> },

          { path: "payments/*", element: <Navigate to="/customer/quotations" replace /> },
          
          { path: "deliveries/*", element: <Navigate to="/customer/quotations" replace /> },

          
          { path: "profile", lazy: async () => ({ Component: (await import('../features/customer/profile/MyProfilePage')).default }) },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute requiredRole="Admin"/>,
    HydrateFallback: PortalLoading,
    children: [
    {
      path: "/admin",
      lazy: async () => ({ Component: (await import('../components/layout/AdminLayout')).default }),
        children: [
          { index: true, lazy: async () => ({ Component: (await import('../features/admin/dashboard/AdminDashboardPage')).default }) },
          
          { path: "machines", lazy: async () => ({ Component: (await import('../features/admin/machine-models/MachineModelsPage')).default }) },
          { path: "machines/new", lazy: async () => ({ Component: (await import('../features/admin/machine-models/CreateMachineModelPage')).default }) },
          { path: "machines/:id/edit", lazy: async () => ({ Component: (await import('../features/admin/machine-models/EditMachineModelPage')).default }) },
          { path: "machine-categories", lazy: async () => ({ Component: (await import('../features/admin/machine-categories/MachineCategoriesPage')).default })},
          
          { path: "inventory", lazy: async () => ({ Component: (await import('../features/admin/machine-inventory/AdminInventoryPage')).default })},

          { path: "customers", lazy: async () => ({ Component: (await import('../features/admin/customers/CustomersPage')).default }) },
          { path: "customers/:id", lazy: async () => ({ Component: (await import('../features/admin/customers/CustomerDetailsPage')).default }) },

          { path: "enquiries", lazy: async () => ({ Component: (await import('../features/admin/enquiries/EnquiriesPage')).default }) },
          { path: "enquiries/:id", lazy: async () => ({ Component: (await import('../features/admin/enquiries/EnquiryDetailsPage')).default }) },
          
          { path: "quotations", lazy: async () => ({ Component: (await import('../features/admin/quotations/QuotationListPage')).default }) },
          { path: "quotations/create", lazy: async () => ({ Component: (await import('../features/admin/quotations/CreateQuotationPage')).default }) },
          { path: "quotations/:id/edit", lazy: async () => ({ Component: (await import('../features/admin/quotations/EditQuotationPage')).default }) },
          { path: "quotations/:id", lazy: async () => ({ Component: (await import('../features/admin/quotations/QuotationDetailsPage')).default }) },

          { path: "orders", lazy: async () => ({ Component: (await import('../features/admin/orders/AdminOrdersPage')).default }) },
          { path: "orders/create", lazy: async () => ({ Component: (await import('../features/admin/orders/AdminCreateOrderPage')).default }) },
          { path: "orders/:id", lazy: async () => ({ Component: (await import('../features/admin/orders/AdminOrderDetailsPage')).default }) },

          { path: "payments", lazy: async () => ({ Component: (await import('../features/admin/payments/AdminPaymentsPage')).default }) },

          { path: "contact-messages", lazy: async () => ({ Component: (await import('../features/admin/contact/ContactMessagePage')).default }) },


          { path: "deliveries", lazy: async () => ({ Component: (await import('../features/admin/deliveries/AdminDeliveriesPage')).default }) },
          { path: "deliveries/create", lazy: async () => ({ Component: (await import('../features/admin/deliveries/AdminCreateDeliveryPage')).default }) },
          { path: "deliveries/:id", lazy: async () => ({ Component: (await import('../features/admin/deliveries/AdminDeliveryDetailsPage')).default }) },
          
          { path: "installations", lazy: async () => ({ Component: (await import('../features/admin/installations/InstallationsPage')).default }) },
          { path: "installations/create", lazy: async () => ({ Component: (await import('../features/admin/installations/CreateInstallationPage')).default }) },
          { path: "installations/:id", lazy: async () => ({ Component: (await import('../features/admin/installations/InstallationDetailsPage')).default }) },
          
          { path: "staff", lazy: async () => ({ Component: (await import('../features/admin/staff/StaffPage')).default }) },
          { path: "staff/new", lazy: async () => ({ Component: (await import('../features/admin/staff/CreateStaffPage')).default }) },
          { path: "staff/:id/edit", lazy: async () => ({ Component: (await import('../features/admin/staff/EditStaffPage')).default }) },
          { path: "staff/:id", lazy: async () => ({ Component: (await import('../features/admin/staff/StaffDetailsPage')).default }) },

          { path: "settings", lazy: async () => ({ Component: (await import('../features/admin/settings/SettingsPage')).default }) },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage />  },
]);
