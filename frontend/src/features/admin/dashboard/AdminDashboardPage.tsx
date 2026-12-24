import { scheduleLoad } from '../../../utils/scheduleLoad'
import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'

import { useAuth } from '../../../app/providers/AuthProvider'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import Skeleton from '../../../components/ui/Skeleton'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { getAdminDashboard } from '../../../services/api/dashboard.api'
import { usePageTitle } from '../../../utils/usePageTitle';

import type { AdminDashboardData } from './types/dashboard.types'

import DashboardCharts from './components/DashboardCharts'
import DashboardStats from './components/DashboardStats'
import InventoryOverview from './components/InventoryOverview'
import NeedsAttention from './components/NeedsAttention'
import QuickActions from './components/QuickActions'
import RecentOrders from './components/RecentOrders'
import RecentContactMessages from './components/RecentContactMessages'

export default function AdminDashboardPage() {
  usePageTitle("Admin dashboard");
  const { user } = useAuth()

  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const showSkeleton = useDelayedVisible(loading)

  const loadDashboard = useCallback(async () => {
    try {
      setError('')

      const response = await getAdminDashboard()

      setDashboard(response.dashboard)
    } catch (err) {
      console.error('Failed to load admin dashboard:', err)
      setError('Unable to load dashboard data. Please try again.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    return scheduleLoad(loadDashboard)
  }, [loadDashboard])

  function reload() {
    setRefreshing(true)
    void loadDashboard()
  }

  const tasks = dashboard?.pending_tasks
  const attentionTotal = tasks
    ? tasks.enquiries_to_review +
      tasks.quotations_awaiting_response +
      tasks.orders_awaiting_payment +
      tasks.paid_orders_awaiting_stock
    : 0

  const availableMachines =
    dashboard?.inventory_statuses.find((item) => item.status === 'available')?.count ?? 0

  const totalMachines =
    dashboard?.inventory_statuses.reduce((total, item) => total + item.count, 0) ?? 0

  // Adjust this to match the fields your user object really has
  const firstName = user?.name?.trim().split(/\s+/)[0]

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-red to-brand-dark p-6 text-white sm:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
        <div aria-hidden="true" className="absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-white/10" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back{firstName ? `, ${firstName}` : ''}
            </h1>
            <p className="mt-2 max-w-xl text-white/90">
              {!dashboard
                ? 'Loading your business overview...'
                : attentionTotal > 0
                  ? `${attentionTotal} ${attentionTotal === 1 ? 'item needs' : 'items need'} your attention today.`
                  : 'Everything is up to date.'}
            </p>
          </div>

          <button
            type="button"
            onClick={reload}
            disabled={refreshing || loading}
            className="inline-flex w-fit shrink-0 items-center justify-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-brand-red transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </section>

      {loading && (
        <div role="status" aria-label="Loading the dashboard" className="min-h-[40rem]">
          {showSkeleton && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((n) => (
                  <Skeleton key={n} className="h-32 rounded-xl" />
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((n) => (
                  <Skeleton key={n} className="h-24 rounded-xl" />
                ))}
              </div>
              <Skeleton className="h-72 rounded-xl" />
            </div>
          )}
        </div>
      )}

      {!loading && error && !dashboard && (
        <ErrorMessage title="Dashboard could not be loaded" message={error} onRetry={reload} />
      )}

      {dashboard && (
        <>
          {error && <ErrorMessage title="Unable to refresh the dashboard" message={error} onRetry={reload} />}

          <NeedsAttention tasks={dashboard.pending_tasks} />

          <DashboardStats
            customers={dashboard.summary.total_customers}
            enquiries={dashboard.summary.total_enquiries}
            quotations={dashboard.summary.total_quotations}
            orders={dashboard.summary.total_orders}
          />

          <DashboardCharts dashboard={dashboard} />

          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RecentOrders orders={dashboard.recent_orders} />
               <RecentContactMessages />
            </div>

            <div className="space-y-6">
              <InventoryOverview total={totalMachines} available={availableMachines} />
              <QuickActions />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
