import { scheduleLoad } from '../../../utils/scheduleLoad'

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Eye,
  ClipboardList,
  Clock,
  FileText,
  AlertCircle,
  Package,
} from "lucide-react";

import { getAdminEnquiries } from "../../../services/api/enquiries.api";
import type { AdminEnquiry, EnquiryStatus } from "./types/enquiry.types";
import { usePageTitle } from '../../../utils/usePageTitle';

type StatusFilter = "all" | EnquiryStatus;

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "quoted", label: "Quoted" },
  { value: "converted", label: "Converted" },
  { value: "cancelled", label: "Cancelled" },
];

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-NP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StatusBadge({ status }: { status: EnquiryStatus }) {
  const styles: Record<EnquiryStatus, string> = {
    new: "bg-blue-50 text-blue-700 ring-blue-600/20",
    reviewing: "bg-amber-50 text-amber-700 ring-amber-600/20",
    quoted: "bg-purple-50 text-purple-700 ring-purple-600/20",
    converted: "bg-green-50 text-green-700 ring-green-600/20",
    cancelled: "bg-red-50 text-red-700 ring-red-600/20",
  };

  const labels: Record<EnquiryStatus, string> = {
    new: "New",
    reviewing: "Reviewing",
    quoted: "Quoted",
    converted: "Converted",
    cancelled: "Cancelled",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: number;
  icon: typeof ClipboardList;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className="rounded-lg bg-red-50 p-3 dark:bg-red-950/40">
          <Icon size={20} className="text-[#C31C2A]" />
        </div>
      </div>
    </div>
  );
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, index) => (
        <tr key={index} className="animate-pulse">
          {Array.from({ length: 6 }).map((__, cellIndex) => (
            <td key={cellIndex} className="px-5 py-5">
              <div className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-700" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function EnquiriesPage() {
  usePageTitle("Enquiries");
  const [enquiries, setEnquiries] = useState<AdminEnquiry[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadEnquiries() {
    try {
      setError("");
      setIsLoading(true);

      const response = await getAdminEnquiries();

      setEnquiries(response.enquiries);
    } catch (err) {
      console.error("Failed to load enquiries:", err);
      setError("Unable to load enquiries. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    return scheduleLoad(loadEnquiries);
  }, []);

  const filteredEnquiries = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return enquiries.filter((enquiry) => {
      const matchesStatus =
        statusFilter === "all" || enquiry.status === statusFilter;

      const matchesSearch =
        !searchTerm ||
        enquiry.enquiry_number.toLowerCase().includes(searchTerm) ||
        enquiry.customer_name.toLowerCase().includes(searchTerm) ||
        (enquiry.company_name ?? "").toLowerCase().includes(searchTerm) ||
        enquiry.email.toLowerCase().includes(searchTerm) ||
        (enquiry.phone ?? "").toLowerCase().includes(searchTerm);

      return matchesStatus && matchesSearch;
    });
  }, [enquiries, search, statusFilter]);

  const summary = useMemo(() => {
    return {
      total: enquiries.length,
      new: enquiries.filter((item) => item.status === "new").length,
      reviewing: enquiries.filter((item) => item.status === "reviewing").length,
      quoted: enquiries.filter((item) => item.status === "quoted").length,
      converted: enquiries.filter((item) => item.status === "converted").length,
    };
  }, [enquiries]);

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-red-50 p-2 dark:bg-red-950/40">
              <ClipboardList className="text-[#C31C2A]" size={22} />
            </div>

            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Enquiries
            </h1>
          </div>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Review customer requests and manage their enquiry progress.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadEnquiries()}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <RefreshCw
            size={16}
            className={isLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total enquiries"
          value={summary.total}
          icon={ClipboardList}
          description="Enquiries currently loaded"
        />

        <SummaryCard
          title="New enquiries"
          value={summary.new}
          icon={AlertCircle}
          description="Waiting for initial review"
        />

        <SummaryCard
          title="Under review"
          value={summary.reviewing}
          icon={Clock}
          description="Being reviewed by staff"
        />

        <SummaryCard
          title="Quoted"
          value={summary.quoted}
          icon={FileText}
          description="Quotation prepared"
        />
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search enquiry number, customer, email or phone..."
              className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#C31C2A] focus:ring-2 focus:ring-[#C31C2A]/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-[#C31C2A] dark:border-gray-700 dark:bg-gray-950 dark:text-white"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span>
            Showing {filteredEnquiries.length} of {enquiries.length} enquiries
          </span>

          {(search || statusFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              className="font-semibold text-[#C31C2A] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={18} />
            {error}
          </div>

          <button
            type="button"
            onClick={() => void loadEnquiries()}
            className="text-sm font-semibold text-red-700 hover:underline dark:text-red-300"
          >
            Try again
          </button>
        </div>
      )}

      {/* Enquiries table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Customer enquiries
            </h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Review incoming machine requests.
            </p>
          </div>

          <Package size={20} className="text-gray-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-gray-50 dark:bg-gray-800/60">
              <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="px-5 py-4">Enquiry</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Machines</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                <LoadingRows />
              ) : filteredEnquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <div className="rounded-full bg-gray-100 p-4 dark:bg-gray-800">
                        <ClipboardList
                          size={26}
                          className="text-gray-400"
                        />
                      </div>

                      <p className="mt-4 font-semibold text-gray-900 dark:text-white">
                        {enquiries.length === 0
                          ? "No enquiries yet"
                          : "No matching enquiries"}
                      </p>

                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {enquiries.length === 0
                          ? "Customer enquiries will appear here when submitted."
                          : "Try changing your search or status filter."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredEnquiries.map((enquiry) => (
                  <EnquiryRow
                    key={enquiry.id}
                    enquiry={enquiry}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 px-5 py-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
          The backend currently returns the latest 50 enquiries.
        </div>
      </div>
    </div>
  );
}

function EnquiryRow({ enquiry }: { enquiry: AdminEnquiry }) {
  return (
    <tr className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40">
      <td className="px-5 py-4">
        <p className="font-semibold text-gray-900 dark:text-white">
          {enquiry.enquiry_number}
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          ID: {enquiry.id}
        </p>
      </td>

      <td className="px-5 py-4">
        <p className="font-medium text-gray-900 dark:text-white">
          {enquiry.customer_name}
        </p>

        {enquiry.company_name && (
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {enquiry.company_name}
          </p>
        )}

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {enquiry.email}
        </p>
      </td>

      <td className="px-5 py-4">
        <span className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
          <Package size={15} className="text-gray-400" />
          {enquiry.total_items}{" "}
          {enquiry.total_items === 1 ? "machine" : "machines"}
        </span>
      </td>

      <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
        {formatDate(enquiry.created_at)}
      </td>

      <td className="px-5 py-4">
        <StatusBadge status={enquiry.status} />
      </td>

      <td className="px-5 py-4 text-right">
        <Link
          to={`/admin/enquiries/${enquiry.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-[#C31C2A] hover:bg-red-50 hover:text-[#C31C2A] dark:border-gray-700 dark:text-gray-200 dark:hover:bg-red-950/30"
        >
          <Eye size={15} />
          View
        </Link>
      </td>
    </tr>
  );
}

export default EnquiriesPage;
