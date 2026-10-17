
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";

import {
  Recycle,
  ArrowLeft,
  Mail,
  Loader2,
} from "lucide-react";

import "@/styles/login.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      await sendPasswordResetEmail(
        auth,
        email.trim()
      );

      setSent(true);
    } catch (err) {
      console.error("Password reset request failed:", err);

      // Do not reveal whether the email exists.
      // A production system should also apply rate limits
      // and abuse protection to reset requests.
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-container">
      {/* LEFT PANEL */}
      <section className="login-left-panel">
        <div className="login-logo">
          <Recycle size={24} strokeWidth={2.5} />
          <span className="login-logo-text">
            Trash Hunt
          </span>
        </div>

        <div className="login-hero">
          <h1 className="login-hero-title">
            A cleaner world.
            <br />
            One discovery
            <br />
            at a time.
          </h1>

          <p className="login-hero-description">
            Your community. Your impact. All in one place.
          </p>
        </div>

        <Recycle
          className="login-recycle-decoration"
          strokeWidth={1.5}
          aria-hidden="true"
        />

        <div />
      </section>

      {/* RIGHT PANEL */}
      <section className="login-right-panel">
        <div className="login-form-wrapper">
          <div className="login-mobile-logo">
            <Recycle size={26} />
            <span className="login-logo-text">
              Trash Hunt
            </span>
          </div>

          <p className="login-subtitle">
            Trash Hunt / Administration
          </p>

          <h2 className="login-title">
            Forgot password?
          </h2>

          <p className="login-description">
            Enter your email address to receive
            password reset instructions.
          </p>

          {sent ? (
            <div role="status">
              <p>
                If an eligible account exists for this
                email, password reset instructions
                will be sent.
              </p>

              <Link
                href="/"
                className="login-button"
              >
                <ArrowLeft size={17} />
                Back to Login
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="login-form"
            >
              <div className="login-field">
                <label
                  htmlFor="email"
                  className="login-label"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  autoComplete="email"
                  placeholder="Enter your email"
                  required
                  className="login-input"
                />
              </div>

              {error && (
                <div
                  className="login-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2
                      size={17}
                      className="login-loading-icon"
                    />
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail size={17} />
                    Send Reset Email
                  </>
                )}
              </button>
            </form>
          )}

          {!sent && (
            <p className="login-footer">
              <Link href="/">
                <ArrowLeft size={14} />
                Back to Login
              </Link>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
