import { scheduleLoad } from '../../../../utils/scheduleLoad'

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Mail, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";

import {
  getContactMessages,
  type ContactMessage,
  type ContactMessageStatus,
} from "../../../../services/api/contact.api";

const statusStyles: Record<ContactMessageStatus, string> = {
  new: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  read: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  replied: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  archived: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
};

function formatDate(date: string) {
  return new Date(date.replace(" ", "T")).toLocaleString();
}

export default function RecentContactMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadMessages = useCallback(async () => {
    try {
      setError("");

      const data = await getContactMessages();

      setMessages(data);
    } catch (err) {
      console.error("Failed to load recent contact messages:", err);
      setError("Unable to load contact messages.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    return scheduleLoad(loadMessages);
  }, [loadMessages]);

  const newMessages = messages.filter(
    (message) => message.status === "new",
  ).length;

  const recentMessages = messages.slice(0, 5);

  function refresh() {
    setRefreshing(true);
    void loadMessages();
  }

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-card shadow-sm mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-brand-red/10 p-2.5 text-brand-red">
            <Mail className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-semibold text-fg">
              Recent Contact Messages
            </h2>
            <p className="mt-1 text-sm text-fg-muted">
              Messages received from your website
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading || refreshing}
          aria-label="Refresh contact messages"
          className="rounded-lg border border-line p-2 text-fg-muted transition hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-3">
        <p className="text-sm text-fg-muted">
          Total messages:{" "}
          <span className="font-semibold text-fg">{messages.length}</span>
        </p>

        <p className="text-sm text-fg-muted">
          New messages:{" "}
          <span className="font-semibold text-brand-red">{newMessages}</span>
        </p>
      </div>

      {loading ? (
        <div className="space-y-3 p-5" role="status">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-16 animate-pulse rounded-lg bg-surface-alt"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 text-center">
          <p className="text-sm text-red-500">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-2 text-sm font-medium text-brand-red hover:underline"
          >
            Try again
          </button>
        </div>
      ) : recentMessages.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <Mail className="mx-auto h-9 w-9 text-fg-muted" />
          <p className="mt-3 font-medium text-fg">No contact messages yet</p>
          <p className="mt-1 text-sm text-fg-muted">
            Messages submitted through your website will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {recentMessages.map((message) => (
            <Link
              key={message.id}
              to="/admin/contact-messages"
              className="block p-5 transition hover:bg-surface-alt"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-fg">
                    {message.name}
                  </p>
                  <p className="mt-1 truncate text-sm text-fg-muted">
                    {message.email}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyles[message.status]}`}
                >
                  {message.status}
                </span>
              </div>

              <p className="mt-3 line-clamp-2 text-sm text-fg-muted">
                {message.message}
              </p>

              <p className="mt-2 text-xs text-fg-muted">
                {formatDate(message.created_at)}
              </p>
            </Link>
          ))}
        </div>
      )}

      <div className="border-t border-line p-4">
        <Link
          to="/admin/contact-messages"
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-red hover:underline"
        >
          View all messages
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
