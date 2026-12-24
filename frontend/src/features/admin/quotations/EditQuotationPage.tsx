import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { ArrowLeft, FileText, Lock } from 'lucide-react'

import { buttonStyles } from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import ErrorMessage from '../../../components/ui/ErrorMessage'
import Skeleton from '../../../components/ui/Skeleton'
import { useDelayedVisible } from '../../../hooks/useDelayedVisible'
import { getAdminMachines } from '../../../services/api/machines.api'
import { getAdminQuotationById, updateAdminQuotation } from '../../../services/api/quotations.api'
import { getApiErrorMessage } from '../../../utils/getApiErrorMessage'
import { usePageTitle } from '../../../utils/usePageTitle';

import QuotationForm from './components/QuotationForm'
import QuotationStatusBadge from './components/QuotationStatusBadge'

import type {
  AdminQuotation,
  CreateQuotationInput,
  QuotationMachineOption,
} from './types/quotation.types'

export default function EditQuotationPage() {
  usePageTitle("Edit quotation");
  const { id } = useParams()
  const navigate = useNavigate()

  const quotationId = Number(id)
  const validId = Boolean(id) && Number.isInteger(quotationId) && quotationId > 0

  const [quotation, setQuotation] = useState<AdminQuotation | null>(null)
  const [machines, setMachines] = useState<QuotationMachineOption[]>([])
  const [loading, setLoading] = useState(validId)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const showSkeleton = useDelayedVisible(loading)

  useEffect(() => {
    if (!validId) return

    let cancelled = false

    async function loadData() {
      try {
        setLoading(true)
        setError('')
        setNotFound(false)

        const [quotationResponse, machineResponse] = await Promise.all([
          getAdminQuotationById(quotationId),
          getAdminMachines(),
        ])

        if (cancelled) return

        setQuotation(quotationResponse.quotation)

        const machineOptions = machineResponse.machines

        // Include inactive models already used in this draft so existing
        // quotation items remain visible while editing.
        const currentItems = quotationResponse.quotation.items ?? []
        const usedMachineIds = new Set(currentItems.map((item) => item.machine_model_id))

        setMachines(
          machineOptions.filter((machine) => machine.is_active === 1 || usedMachineIds.has(machine.id))
        )
      } catch (err) {
        if (cancelled) return

        if (isAxiosError(err) && err.response?.status === 404) {
          setNotFound(true)
        } else {
          setError('Unable to load the quotation.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadData()
    return () => {
      cancelled = true
    }
  }, [quotationId, validId, reloadKey])

  async function handleUpdate(input: CreateQuotationInput) {
    if (!quotation) return

    setSubmitting(true)

    try {
      await updateAdminQuotation(quotation.id, {
        items: input.items,
        discount_paisa: input.discount_paisa,
        tax_amount_paisa: input.tax_amount_paisa,
        valid_until: input.valid_until,
        terms: input.terms,
      })

      navigate(`/admin/quotations/${quotation.id}`)
    } catch (err) {
      throw new Error(
        getApiErrorMessage(err, 'Could not update the quotation. It may no longer be editable.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  const backLink = (
    <Link
      to={quotation ? `/admin/quotations/${quotation.id}` : '/admin/quotations'}
      className="inline-flex items-center gap-2 text-sm font-medium text-fg-muted transition-colors hover:text-accent"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {quotation ? 'Back to quotation' : 'Quotations'}
    </Link>
  )

  if (!validId || notFound) {
    return (
      <div>
        {backLink}
        <EmptyState
          as="h2"
          className="mt-6"
          icon={<FileText className="h-7 w-7" aria-hidden="true" />}
          title="Quotation not found"
          message="This quotation does not exist or has been removed."
          action={
            <Link to="/admin/quotations" className={buttonStyles()}>
              Back to quotations
            </Link>
          }
        />
      </div>
    )
  }

  if (loading) {
    return (
      <div role="status" aria-label="Loading quotation" className="min-h-[32rem]">
        {backLink}
        {showSkeleton && (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Skeleton className="h-72 rounded-xl" />
              <Skeleton className="h-48 rounded-xl" />
            </div>
            <Skeleton className="h-96 rounded-xl" />
          </div>
        )}
      </div>
    )
  }

  if (error || !quotation) {
    return (
      <div>
        {backLink}
        <ErrorMessage
          className="mt-6"
          title="Unable to load quotation"
          message={error || 'Quotation not found.'}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    )
  }

  if (quotation.status !== 'draft') {
    return (
      <div>
        {backLink}
        <EmptyState
          as="h2"
          className="mt-6"
          icon={<Lock className="h-7 w-7" aria-hidden="true" />}
          title="This quotation cannot be edited"
          message="Only draft quotations can be edited. To make changes to a sent quotation, create a new version instead."
          action={
            <Link to={`/admin/quotations/${quotation.id}`} className={buttonStyles()}>
              Return to quotation
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div>
      {backLink}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Edit quotation</h1>
          <p className="mt-1 font-mono text-sm text-fg-muted">{quotation.quotation_number}</p>
        </div>
        <QuotationStatusBadge status={quotation.status} />
      </div>

      <div className="mt-8">
        <QuotationForm
          key={quotation.id}
          quotation={quotation}
          enquiries={[]}
          machines={machines}
          submitting={submitting}
          onSubmit={handleUpdate}
          onCancel={() => navigate(`/admin/quotations/${quotation.id}`)}
        />
      </div>
    </div>
  )
}
