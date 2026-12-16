
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Recycle, Leaf, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase";
import { loginAdmin } from "@/services/authService";
import "@/styles/login.css";
import Link from "next/link";
import { sendEmailVerification } from "firebase/auth";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
    await loginAdmin(email, password);

    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Unable to retrieve the signed-in user.");
    }

    const idToken = await currentUser.getIdToken(true);

    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "same-origin",
      body: JSON.stringify({ idToken }),
    });

    if (!response.ok) {
      const result = await response.json();

      throw new Error(
        result.error || "Unable to create administrator session."
      );
    }

    router.replace("/dashboard");
    router.refresh();
    } catch (error) {
      console.error("Admin login failed:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };


  const handleSendVerification = async () => {
    try {
      const user = auth.currentUser;

      if (!user) {
        setError("Please sign in first.");
        return;
      }

      await sendEmailVerification(user);

      setError(
        "Verification email sent! Please check your inbox."
      );
    } catch (error) {
      console.error("Email verification failed:", error);

      setError(
        "Unable to send verification email. Please try again."
      );
    }
  };


  return (
    <main className="login-container">

      {/* LEFT PANEL */}
      <section className="login-left-panel">

        {/* Logo */}
        <div className="login-logo">
          <span className="login-brand-icon">
            <Leaf size={23} />
          </span>

          <span className="login-logo-text">
            Trash Hunt
          </span>
        </div>

        {/* Main Text */}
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

        {/* Decorative Recycle Symbol */}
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

          {/* Mobile Logo */}
          <div className="login-mobile-logo">
            <span className="login-brand-icon">
              <Leaf size={23} />
            </span>

            <span className="login-logo-text">
              Trash Hunt
            </span>
          </div>

          {/* Header */}
          <p className="login-subtitle">
            Trash Hunt / Administration
          </p>

          <h2 className="login-title">
            Welcome back.
          </h2>

          <p className="login-description">
            Sign in to manage your growing community.
          </p>

          {/* Login Form */}
          <form
            onSubmit={handleLogin}
            className="login-form"
          >

            {/* Email */}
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
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                className="login-input"
              />
            </div>

            {/* Password */}
            <div className="login-field">
              <label
                htmlFor="password"
                className="login-label"
              >
                Password
              </label>

              <div className="login-password-wrapper">

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className="login-input login-password-input"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  className="login-password-toggle"
                >
                  {showPassword ? (
                    <Eye size={18} />
                  ) : (
                    <EyeOff size={18} />
                  )}
                </button>

              </div>

              {/* Forgot Password */}
              <div className="login-forgot-password">
                <Link href="/forgot-password">
                  Forgot password?
                </Link>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="login-error"
              >
                {error}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="login-button"
            >
              {loading ? (
                <>
                  <Loader2
                    size={17}
                    className="login-loading-icon"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in to dashboard
                  <ArrowRight size={17} />
                </>
              )}
            </button>

          </form>

          {/* Footer */}
          <p className="login-footer">
            Access is restricted to approved administrators.
          </p>

        </div>
      </section>
    </main>
  );
}
