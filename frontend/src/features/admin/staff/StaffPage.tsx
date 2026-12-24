import { scheduleLoad } from '../../../utils/scheduleLoad'

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  EyeOff,
  Plus,
  RefreshCw,
  SearchX,
  Users,
} from "lucide-react";

import Button from "../../../components/ui/Button";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import ErrorMessage from "../../../components/ui/ErrorMessage";
import Skeleton from "../../../components/ui/Skeleton";
import SummaryCard from "../../../components/ui/SummaryCard";

import { useDelayedVisible } from "../../../hooks/useDelayedVisible";
import {
  getAdminStaff,
  getStaffRoles,
  updateStaffStatus,
} from "../../../services/api/staff.api";
import { getApiErrorMessage } from "../../../utils/getApiErrorMessage";
import { usePageTitle } from '../../../utils/usePageTitle';

import StaffFilters from "./components/StaffFilters";
import StaffTable from "./components/StaffTable";

import type {
  StaffMember,
  StaffRole,
} from "./types/staff.types";

function StaffPage() {
  usePageTitle("Staff management");
  const navigate = useNavigate();
  const location = useLocation();

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);

  const [search, setSearch] = useState("");
  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusActionError, setStatusActionError] = useState("");

  const [successMessage, setSuccessMessage] = useState(
    (location.state as { successMessage?: string } | null)?.successMessage ?? ""
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [staffResponse, rolesResponse] = await Promise.all([
        getAdminStaff(),
        getStaffRoles(),
      ]);

      setStaff(staffResponse.staff);
      setRoles(rolesResponse.roles);
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Failed to load staff. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    return scheduleLoad(loadData);
  }, [loadData]);

  useEffect(() => {
    if (successMessage) {
      const timer = window.setTimeout(() => setSuccessMessage(""), 5000);
      return () => window.clearTimeout(timer);
    }
  }, [successMessage]);

  const filteredStaff = useMemo(() => {
    const term = search.trim().toLowerCase();

    return staff.filter((member) => {
      const matchesSearch =
        !term ||
        member.name.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term);

      const matchesRole =
        !roleId || member.role_id === Number(roleId);

      const matchesStatus =
        !status ||
        (status === "active" && member.is_active === 1) ||
        (status === "inactive" && member.is_active === 0);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [staff, search, roleId, status]);

  const totalCount = staff.length;
  const activeCount = staff.filter((member) => member.is_active === 1).length;
  const inactiveCount = totalCount - activeCount;

  const initialLoading = isLoading && totalCount === 0;
  const showSkeleton = useDelayedVisible(initialLoading);
  const failedToLoad = !isLoading && Boolean(error) && totalCount === 0;

  function clearFilters() {
    setSearch("");
    setRoleId("");
    setStatus("");
  }

  function handleAdd() {
    navigate("/admin/staff/new");
  }

  function handleView(member: StaffMember) {
    navigate(`/admin/staff/${member.id}`);
  }

  function handleEdit(member: StaffMember) {
    navigate(`/admin/staff/${member.id}/edit`);
  }

  function handleToggleStatus(member: StaffMember) {
    setStatusActionError("");
    setSelectedStaff(member);
  }

  async function confirmStatusChange() {
    if (!selectedStaff) return;

    const nextStatus = selectedStaff.is_active !== 1;

    setIsUpdatingStatus(true);
    setStatusActionError("");

    try {
      const response = await updateStaffStatus(
        selectedStaff.id,
        nextStatus
      );

      setStaff((current) =>
        current.map((member) =>
          member.id === selectedStaff.id
            ? response.staff
            : member
        )
      );

      setSelectedStaff(null);
    } catch (error) {
      setStatusActionError(
        getApiErrorMessage(
          error,
          "Failed to update staff status. Please try again."
        )
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Staff management
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            Manage staff accounts, roles and account access.
          </p>
        </div>

        <Button onClick={handleAdd} className="w-fit">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add staff
        </Button>
      </div>

      <div className="mt-8 space-y-6">
        {successMessage && (
          <div
            role="status"
            className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
          >
            {successMessage}
          </div>
        )}

        {initialLoading && (
          <div role="status" aria-label="Loading staff" className="min-h-[32rem]">
            {showSkeleton && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[0, 1, 2].map((item) => (
                    <Skeleton key={item} className="h-24 rounded-xl" />
                  ))}
                </div>
                <Skeleton className="h-16 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
              </div>
            )}
          </div>
        )}

        {failedToLoad && (
          <ErrorMessage
            title="Unable to load staff"
            message={error}
            onRetry={() => void loadData()}
          />
        )}

        {!initialLoading && !failedToLoad && (
          <>
            {error && (
              <ErrorMessage
                title="Unable to refresh staff"
                message={error}
                onRetry={() => void loadData()}
              />
            )}

            <section
              aria-label="Staff summary"
              className="grid gap-4 sm:grid-cols-3"
            >
              <SummaryCard
                label="Total staff"
                value={totalCount}
                icon={Users}
              />
              <SummaryCard
                label="Active"
                value={activeCount}
                icon={CheckCircle2}
                tone="success"
                active={status === "active"}
                onClick={() =>
                  setStatus(status === "active" ? "" : "active")
                }
              />
              <SummaryCard
                label="Inactive"
                value={inactiveCount}
                icon={EyeOff}
                tone="muted"
                active={status === "inactive"}
                onClick={() =>
                  setStatus(status === "inactive" ? "" : "inactive")
                }
              />
            </section>

            {totalCount === 0 ? (
              <EmptyState
                as="h2"
                icon={<Users className="h-7 w-7" aria-hidden="true" />}
                title="No staff accounts yet"
                message="Create a staff account to give your team access to the admin system."
                action={
                  <Button onClick={handleAdd}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add staff
                  </Button>
                }
              />
            ) : (
              <>
                <StaffFilters
                  search={search}
                  roleId={roleId}
                  status={status}
                  roles={roles}
                  onSearchChange={setSearch}
                  onRoleChange={setRoleId}
                  onStatusChange={setStatus}
                  onClear={clearFilters}
                />

                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-fg-muted" aria-live="polite">
                    Showing{" "}
                    <span className="font-semibold text-fg">
                      {filteredStaff.length}
                    </span>{" "}
                    of {totalCount} staff members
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

                {filteredStaff.length === 0 ? (
                  <EmptyState
                    as="h2"
                    icon={<SearchX className="h-7 w-7" aria-hidden="true" />}
                    title="No staff members found"
                    message="Try another search term, role or account status."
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
                  <StaffTable
                    staff={filteredStaff}
                    onView={handleView}
                    onEdit={handleEdit}
                    onToggleStatus={handleToggleStatus}
                  />
                )}
              </>
            )}
          </>
        )}

        <ConfirmDialog
          open={selectedStaff !== null}
          tone={selectedStaff?.is_active === 1 ? "danger" : "primary"}
          title={
            selectedStaff?.is_active === 1
              ? "Deactivate staff account?"
              : "Activate staff account?"
          }
          description={
            selectedStaff
              ? selectedStaff.is_active === 1
                ? `${selectedStaff.name} will no longer be able to sign in. Their account and history will be preserved.`
                : `${selectedStaff.name} will be able to sign in again.`
              : ""
          }
          confirmLabel={
            selectedStaff?.is_active === 1 ? "Deactivate" : "Activate"
          }
          loadingLabel="Updating..."
          loading={isUpdatingStatus}
          error={statusActionError || null}
          onConfirm={() => void confirmStatusChange()}
          onCancel={() => setSelectedStaff(null)}
        />
      </div>
    </div>
  );
}

export default StaffPage;
