
"use client";

import { useState, type FormEvent } from "react";
import { X, Plus, Copy, Check, LoaderCircle } from "lucide-react";

type AdminRole = "admin" | "super_admin";

type Props = {
  onClose: () => void;
  onCreated: () => void;
};

export default function AddAdministratorModal({
  onClose,
  onCreated,
}: Props) {
  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("admin");

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [invitationLink, setInvitationLink] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || invitationLink) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          adminName: adminName.trim(),
          email: email.trim().toLowerCase(),
          role,
        }),
      });

      const result = await response.json();

        if (!response.ok) {
        throw new Error(
            result.error || "Unable to send invitation."
        );
        }

        if (result.emailSent !== true) {
            throw new Error(
                "The invitation email was not confirmed as sent."
            );
            }

            setInvitationLink(result.invitationLink ?? "");
            setShowSuccessModal(true);
        } catch (err) {
        setError(
            err instanceof Error ? err.message : "Something went wrong."
        );
        } finally {
        setSaving(false);
        }
    }

    async function handleCopy() {
        try {
        await navigator.clipboard.writeText(invitationLink);
        setCopied(true);
        } catch {
        setError("Unable to copy the invitation link.");
        }
    }

    function handleSuccessClose() {
    onCreated();
    onClose();
    }   

    if (showSuccessModal) {
    return (
        <div className="th-modal-overlay">
        <div
            className="th-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invitation-success-title"
        >
            <div className="th-modal-header">
            <div>
                <div className="th-modal-kicker">
                TRASH HUNT ADMINISTRATION
                </div>
                <h2 id="invitation-success-title">
                Invitation Sent!
                </h2>
                <p>
                Administrator invitation created successfully.
                </p>
            </div>

            <button
                type="button"
                className="th-modal-close"
                onClick={handleSuccessClose}
                aria-label="Close"
            >
                <X size={19} />
            </button>
            </div>

            <div className="th-modal-body">
            <div
                style={{
                textAlign: "center",
                padding: "24px 0",
                }}
            >
                <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    marginBottom: 20,
                }}
                >
                <Check size={54} color="#3a9b65" strokeWidth={2.5} />
                </div>

                <h3>Invitation Sent Successfully!</h3>

                <p style={{ marginTop: 14 }}>
                The invitation email was submitted for delivery to:
                </p>

                <strong>{email}</strong>

                <p style={{ marginTop: 16 }}>
                The recipient can accept the invitation
                using the link sent to their email.
                </p>

                <p style={{ marginTop: 12 }}>
                This invitation expires in 48 hours.
                </p>
            </div>
            </div>

            <div className="th-modal-footer">
            <button
                type="button"
                className="th-btn-create"
                onClick={handleSuccessClose}
            >
                Done
            </button>
            </div>
        </div>
        </div>
    );
    }


  return (
    <div className="th-modal-overlay">
      <div
        className="th-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-admin-title"
      >
        <div className="th-modal-header">
          <div>
            <div className="th-modal-kicker">
              TRASH HUNT ADMINISTRATION
            </div>
            <h2 id="add-admin-title">Add Administrator</h2>
            <p>
              Invite a new administrator to access the Trash Hunt Admin Website.
            </p>
          </div>

          <button
            type="button"
            className="th-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        {!invitationLink ? (
          <form onSubmit={handleSubmit}>
            <div className="th-modal-body">
              <div className="th-form-group">
                <label htmlFor="add-admin-name">
                  Administrator Name
                </label>
                <input
                  id="add-admin-name"
                  type="text"
                  value={adminName}
                  onChange={(event) => setAdminName(event.target.value)}
                  placeholder="Enter administrator name"
                  required
                  minLength={2}
                  maxLength={100}
                />
              </div>

              <div className="th-form-group">
                <label htmlFor="add-admin-email">
                  Email Address
                </label>
                <input
                  id="add-admin-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter administrator email"
                  required
                  maxLength={254}
                />
              </div>

              <div className="th-form-group">
                <label htmlFor="add-admin-role">
                  Administrator Role
                </label>
                <select
                  id="add-admin-role"
                  value={role}
                  onChange={(event) =>
                    setRole(event.target.value as AdminRole)
                  }
                >
                  <option value="admin">Administrator</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              <p className="th-subtitle">
                The invited person must accept the invitation and verify
                ownership of their email before receiving administrator access.
              </p>

              {error && (
                <div className="th-form-error" role="alert">
                  {error}
                </div>
              )}
            </div>

            <div className="th-modal-footer">
              <button
                type="submit"
                className="th-btn-create"
                disabled={saving}
              >
                {saving ? (
                  <LoaderCircle size={17} />
                ) : (
                  <Plus size={17} />
                )}
                {saving ? "Creating..." : "Create Invitation"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="th-modal-body">
              <p>
                Invitation created for <strong>{email}</strong>.
                Share this link privately with the invited administrator.
              </p>

              <div className="th-form-group">
                <label htmlFor="admin-invitation-link">
                  Invitation Link
                </label>
                <input
                  id="admin-invitation-link"
                  value={invitationLink}
                  readOnly
                />
              </div>

              {error && (
                <div className="th-form-error" role="alert">
                  {error}
                </div>
              )}
            </div>

            <div className="th-modal-footer">
              <button
                type="button"
                className="th-btn-cancel"
                onClick={onClose}
              >
                Done
              </button>

              <button
                type="button"
                className="th-btn-create"
                onClick={handleCopy}
              >
                {copied ? <Check size={17} /> : <Copy size={17} />}
                {copied ? "Copied" : "Copy Link"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
