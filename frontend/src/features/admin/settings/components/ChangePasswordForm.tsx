
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { LockKeyhole } from "lucide-react";

import Input from "../../../../components/ui/Input";
import Button from "../../../../components/ui/Button";
import SettingsSection from "./SettingsSection";
import { changePassword } from "../../../../services/api/auth.api";
import { useAuth } from "../../../../app/providers/AuthProvider";

function ChangePasswordForm() {
  const navigate = useNavigate();
  const { clearSession } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("Your new password must be at least 8 characters.");
      return;
    }

    if (newPassword.length > 128) {
      setError("Your new password cannot exceed 128 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Your new passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("Your new password must be different from your current password.");
      return;
    }

    try {
      setLoading(true);

      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      // The backend has cleared the authentication cookie.
      // Clear local auth state and notify other open tabs.
      clearSession();

      navigate("/admin/login", {
        replace: true,
        state: {
          message: "Password changed successfully. Please log in again.",
        },
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ??
            "Unable to change your password. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SettingsSection
      title="Change password"
      description="Update your password to keep your administrator account secure."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />

          <div className="hidden md:block" />

          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            hint="Use at least 8 characters."
            required
            minLength={8}
            maxLength={128}
          />

          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            minLength={8}
            maxLength={128}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end border-t border-line pt-4">
          <Button type="submit" loading={loading} loadingText="Changing password...">
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            Change password
          </Button>
        </div>
      </form>
    </SettingsSection>
  );
}

export default ChangePasswordForm;
