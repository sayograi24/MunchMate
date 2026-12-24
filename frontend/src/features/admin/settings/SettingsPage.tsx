import { scheduleLoad } from '../../../utils/scheduleLoad'

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { Building2, Save } from "lucide-react";

import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";
import { usePageTitle } from "../../../utils/usePageTitle";
import { useBusinessSettings } from "../../../app/providers/BusinessSettingsContext";

import SettingsSection from "./components/SettingsSection";
import BusinessInformationForm from "./components/BusinessInformationForm";
import ChangePasswordForm from "./components/ChangePasswordForm";

import {
  getSettings,
  updateSettings,
} from "../../../services/api/settings.api";

import type {
  SystemSettings,
  BusinessInformation,
} from "./types/settings.types";

function SettingsPage() {
  usePageTitle("Settings");

  const { updateBusiness } = useBusinessSettings();

  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load settings from the backend.
  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getSettings();
      setSettings(response.settings);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ??
            "Unable to load system settings."
        );
      } else {
        setError("Something went wrong while loading settings.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    return scheduleLoad(loadSettings);
  }, [loadSettings]);

  // Update business information locally before saving.
  function updateBusinessInformation(
    field: keyof BusinessInformation,
    value: string
  ) {
    setSettings((previous) =>
      previous
        ? ({ ...previous, [field]: value } as SystemSettings)
        : previous
    );

    setSuccess("");
  }

  // Update system preferences locally before saving.
  // function updateSystemPreferences(
  //   field: keyof SystemPreferences,
  //   value: string
  // ) {
  //   setSettings((previous) =>
  //     previous
  //       ? ({ ...previous, [field]: value } as SystemSettings)
  //       : previous
  //   );

  //   setSuccess("");
  // }

  // Save settings and synchronize shared business information.
  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!settings) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await updateSettings(settings);

      // Update the Settings page's local state.
      setSettings(response.settings);

      // Update business information shared across the application.
      updateBusiness({
        business_name: response.settings.business_name,
        business_email: response.settings.business_email,
        business_phone: response.settings.business_phone,
        business_address: response.settings.business_address,
      });

      setSuccess(response.message);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ??
            "Unable to save settings. Please try again."
        );
      } else {
        setError("Something went wrong while saving settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  // Loading state.
  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-7 w-48 animate-pulse rounded bg-hover" />
          <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded bg-hover" />
        </div>

        <div className="h-64 animate-pulse rounded-xl border border-line bg-card" />
        <div className="h-48 animate-pulse rounded-xl border border-line bg-card" />
      </div>
    );
  }

  // Error state when settings could not be loaded.
  if (error && !settings) {
    return (
      <ErrorMessage
        title="Settings unavailable"
        message={error}
        onRetry={() => void loadSettings()}
      />
    );
  }

  if (!settings) return null;

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-fg">
          Settings
        </h1>

        <p className="mt-1 text-sm text-fg-muted">
          Manage your business information and system preferences.
        </p>
      </div>

      {/* Error feedback */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {/* Success feedback */}
      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200"
        >
          {success}
        </div>
      )}

      {/* Business information and system preferences */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Business information */}
        <SettingsSection
          title="Business information"
          description="These details identify your business and can be used in customer-facing documents."
        >
          <div className="mb-5 flex items-center gap-2 text-sm font-medium text-fg-muted">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Business details
          </div>

          <BusinessInformationForm
            value={settings}
            onChange={updateBusinessInformation}
          />
        </SettingsSection>

        

        {/* Save button */}
        <div className="flex justify-end">
          <Button
            type="submit"
            loading={saving}
            loadingText="Saving settings..."
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save settings
          </Button>
        </div>
      </form>

      {/* Password changes are independent of general settings. */}
      <ChangePasswordForm />
    </div>
  );
}

export default SettingsPage;
