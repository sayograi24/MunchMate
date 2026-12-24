import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  UserRoundX,
  RefreshCw,
  SearchX,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import ErrorMessage from "../../../components/ui/ErrorMessage";
import Skeleton from "../../../components/ui/Skeleton";
import SummaryCard from "../../../components/ui/SummaryCard";

import { useDelayedVisible } from "../../../hooks/useDelayedVisible";
import { getApiErrorMessage } from "../../../utils/getApiErrorMessage";
import { usePageTitle } from '../../../utils/usePageTitle';
import { getAdminCustomers } from "../../../services/api/customers.api";

import type { AdminCustomer } from "./types/customer.types";
import CustomerFilters from "./components/CustomerFilters";
import CustomersTable from "./components/CustomersTable";


function CustomersPage() {
  usePageTitle("Customers");
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<AdminCustomer[]>([]);

  const [search, setSearch] = useState("");
  const [customerType, setCustomerType] = useState("");
  const [accountStatus, setAccountStatus] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await getAdminCustomers();
      setCustomers(response.customers);
    } catch (error) {
      setError(
        getApiErrorMessage(
          error,
          "Failed to load customers. Please try again.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    return scheduleLoad(loadData);
  }, [loadData]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const searchTerm = search.trim().toLowerCase();

      const matchesSearch =
        !searchTerm ||
        customer.name.toLowerCase().includes(searchTerm) ||
        customer.email.toLowerCase().includes(searchTerm) ||
        (customer.phone ?? "").toLowerCase().includes(searchTerm) ||
        (customer.company_name ?? "").toLowerCase().includes(searchTerm) ||
        String(customer.id).includes(searchTerm);

      const matchesType =
        !customerType || customer.customer_type === customerType;

      const matchesStatus =
        !accountStatus ||
        (accountStatus === "active" && customer.account_is_active === 1) ||
        (accountStatus === "inactive" && customer.account_is_active === 0) ||
        (accountStatus === "unlinked" && customer.account_is_active === null);

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [customers, search, customerType, accountStatus]);

  const totalCount = customers.length;

  const activeCount = customers.filter(
    (customer) => customer.account_is_active === 1,
  ).length;

  const inactiveCount = customers.filter(
    (customer) => customer.account_is_active === 0,
  ).length;

  const unlinkedCount = customers.filter(
    (customer) => customer.account_is_active === null,
  ).length;

  function clearFilters() {
    setSearch("");
    setCustomerType("");
    setAccountStatus("");
  }

  function handleView(customer: AdminCustomer) {
    navigate(`/admin/customers/${customer.id}`);
  }

  // Delay the skeleton slightly to avoid flashing on quick requests.
  const initialLoading = isLoading && totalCount === 0;
  const showSkeleton = useDelayedVisible(initialLoading);
  const failedToLoad = !isLoading && Boolean(error) && totalCount === 0;

  return (
    <div>
      {/* Page heading */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Customers
        </h1>

        <p className="text-sm text-fg-muted">
          View and manage customer information and login account details.
        </p>
      </div>

      <div className="mt-8 space-y-6">
        {/* Initial loading */}
        {initialLoading && (
          <div
            role="status"
            aria-label="Loading customers"
            className="min-h-[32rem]"
          >
            {showSkeleton && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[0, 1, 2, 3].map((n) => (
                    <Skeleton key={n} className="h-24 rounded-xl" />
                  ))}
                </div>

                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
              </div>
            )}
          </div>
        )}

        {/* First-load error */}
        {failedToLoad && (
          <ErrorMessage
            title="Unable to load customers"
            message={error}
            onRetry={() => void loadData()}
          />
        )}

        {!initialLoading && !failedToLoad && (
          <>
            {/* Refresh error */}
            {error && (
              <ErrorMessage
                title="Unable to refresh customers"
                message={error}
                onRetry={() => void loadData()}
              />
            )}

            {/* Summary cards */}
            <section aria-label="Customer summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total customers" value={totalCount} icon={Users} />

            <SummaryCard
                label="Active accounts"
                value={activeCount}
                icon={UserCheck}
                tone="success"
                active={accountStatus === "active"}
                onClick={() => setAccountStatus(accountStatus === "active" ? "" : "active")}
            />

            <SummaryCard
                label="Inactive accounts"
                value={inactiveCount}
                icon={UserX}
                tone="muted"
                active={accountStatus === "inactive"}
                onClick={() => setAccountStatus(accountStatus === "inactive" ? "" : "inactive")}
            />

            <SummaryCard
                label="No login account"
                value={unlinkedCount}
                icon={UserRoundX}
                tone="muted"
                active={accountStatus === "unlinked"}
                onClick={() => setAccountStatus(accountStatus === "unlinked" ? "" : "unlinked")}
            />
            </section>

            {totalCount === 0 ? (
              <EmptyState
                as="h2"
                icon={<UserRound className="h-7 w-7" aria-hidden="true" />}
                title="No customers yet"
                message="Customers will appear here when customer profiles are registered."
              />
            ) : (
              <>
                <CustomerFilters
                  search={search}
                  customerType={customerType}
                  accountStatus={accountStatus}
                  onSearchChange={setSearch}
                  onCustomerTypeChange={setCustomerType}
                  onAccountStatusChange={setAccountStatus}
                  onClear={clearFilters}
                />

                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-fg-muted" aria-live="polite">
                    Showing{" "}
                    <span className="font-semibold text-fg">
                      {filteredCustomers.length}
                    </span>{" "}
                    of {totalCount} customers
                  </p>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void loadData()}
                    disabled={isLoading}
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    Refresh
                  </Button>
                </div>

                {filteredCustomers.length === 0 ? (
                  <EmptyState
                    as="h2"
                    icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
                    title="No customers found"
                    message="Try another search word or change your filters."
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={clearFilters}
                      >
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <CustomersTable
                    customers={filteredCustomers}
                    onView={handleView}
                  />
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default CustomersPage;
