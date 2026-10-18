
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  reload,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  LogIn,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import "@/styles/accept-invite.css";

type Mode = "login" | "register";

export default function AcceptInvitePage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [invitationId, setInvitationId] = useState("");
  const [token, setToken] = useState("");
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setInvitationId(params.get("id") ?? "");
    setToken(params.get("token") ?? "");

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setVerified(user?.emailVerified ?? false);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const step = accepted
    ? 4
    : !currentUser
      ? 1
      : !verified
        ? 2
        : 3;

  async function handleAuthentication(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    if (!authReady || loading) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const normalizedEmail = email.trim().toLowerCase();

      if (auth.currentUser) {
        await signOut(auth);
      }

      const credential =
        mode === "register"
          ? await createUserWithEmailAndPassword(
              auth,
              normalizedEmail,
              password
            )
          : await signInWithEmailAndPassword(
              auth,
              normalizedEmail,
              password
            );

      setCurrentUser(credential.user);
      setVerified(credential.user.emailVerified);
      setPassword("");

      if (!credential.user.emailVerified) {
        if (mode === "register") {
          await sendEmailVerification(credential.user);
          setMessage(
            "Account created! We sent a verification email to your inbox."
          );
        } else {
          setMessage(
            "Please verify your email address before continuing."
          );
        }
      } else {
        setMessage("Signed in successfully!");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckVerification() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Please sign in first.");

      await reload(user);

      setVerified(user.emailVerified);

      if (user.emailVerified) {
        setMessage("Email verified successfully!");
      } else {
        setError(
          "Your email is not verified yet. Open the verification link in your inbox, then try again."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to check verification."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSendVerification() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Please sign in first.");

      await sendEmailVerification(user);
      setMessage(
        "A new verification email has been sent. Please check your inbox."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send verification email."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSwitchAccount() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await signOut(auth);
      setCurrentUser(null);
      setVerified(false);
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to switch account."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (!invitationId || !token) {
        throw new Error("Invalid invitation link.");
      }

      const user = auth.currentUser;
      if (!user) throw new Error("Please sign in first.");

      await reload(user);
      setVerified(user.emailVerified);

      if (!user.emailVerified) {
        throw new Error("Please verify your email first.");
      }

      const idToken = await user.getIdToken(true);

      const response = await fetch(
        "/api/admin/invitations/accept",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            invitationId,
            token,
            idToken,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to accept invitation."
        );
      }

      setAccepted(true);
      setMessage("");
      window.history.replaceState(null, "", "/accept-invite");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to accept invitation."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="th-invite-page">
      <section className="th-invite-card">
        <div className="th-invite-hero">
          <div className="th-invite-hero-icon">
            {accepted ? (
              <CheckCircle2 size={34} />
            ) : (
              <Mail size={34} />
            )}
          </div>

          <div className="th-invite-kicker">
            SECURE ADMINISTRATOR INVITATION
          </div>

          <h1 className="th-invite-title">
            {accepted
              ? "Welcome to Trash Hunt!"
              : "You're Invited!"}
          </h1>

          <p className="th-invite-subtitle">
            {accepted
              ? "Your administrator access has been activated successfully."
              : "Complete the steps below to join the Trash Hunt administration team."}
          </p>
        </div>

        <div className="th-invite-steps">
          {[
            { number: 1, label: "Account" },
            { number: 2, label: "Verify" },
            { number: 3, label: "Accept" },
          ].map((item) => (
            <div
              key={item.number}
              className={`th-invite-step ${
                step > item.number
                  ? "completed"
                  : step === item.number
                    ? "active"
                    : ""
              }`}
            >
              <span className="th-invite-step-number">
                {step > item.number ? (
                  <CheckCircle2 size={16} />
                ) : (
                  item.number
                )}
              </span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div className="th-invite-content">
          {!authReady && (
            <p className="th-invite-message">
              Checking your account...
            </p>
          )}

          {authReady && !accepted && (!invitationId || !token) && (
            <div className="th-invite-error" role="alert">
              This invitation link is incomplete or invalid.
              Please open the original link from your email.
            </div>
          )}

          {authReady && step === 1 && (
            <>
              <h2>Get Started</h2>
              <p className="th-invite-section-desc">
                Use the email address that received your invitation.
              </p>

              <div className="th-invite-tabs">
                <button
                  type="button"
                  className={`th-invite-tab ${
                    mode === "login" ? "active" : ""
                  }`}
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  disabled={loading}
                >
                  <LogIn size={18} />
                  Sign In
                </button>
                <button
                  type="button"
                  className={`th-invite-tab ${
                    mode === "register" ? "active" : ""
                  }`}
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  disabled={loading}
                >
                  <UserPlus size={18} />
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuthentication}>
                <div className="th-invite-field">
                  <label htmlFor="invite-email">Email Address</label>
                  <input
                    id="invite-email"
                    type="email"
                    placeholder="Enter your invited email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    required
                  />
                </div>

                <div className="th-invite-field">
                  <label htmlFor="invite-password">Password</label>
                  <div className="th-invite-password">
                    <input
                      id="invite-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                      value={password}
                      onChange={(event) =>
                        setPassword(event.target.value)
                      }
                      minLength={6}
                      required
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
                    >
                      {showPassword ? (
                        <Eye size={18} />
                      ) : (
                        <EyeOff size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="th-invite-primary th-invite-full"
                  disabled={
                    loading || !invitationId || !token
                  }
                >
                  {loading
                    ? "Please wait..."
                    : mode === "register"
                      ? "Create Account"
                      : "Sign In"}
                  {!loading && <ArrowRight size={18} />}
                </button>
              </form>
            </>
          )}

          {authReady && step === 2 && (
            <div className="th-invite-stage">
              <div className="th-invite-stage-icon">
                <MailCheck size={30} />
              </div>
              <h2>Verify Your Email</h2>
              <p className="th-invite-section-desc">
                We've reached the email verification step.
                Check your inbox and click the verification link
                sent by Firebase.
              </p>

              <div className="th-invite-email-box">
                {currentUser?.email}
              </div>

              <button
                type="button"
                className="th-invite-primary th-invite-full"
                onClick={handleCheckVerification}
                disabled={loading}
              >
                <RefreshCw size={17} />
                I've Verified My Email
              </button>

              <button
                type="button"
                className="th-invite-text-button"
                onClick={handleSendVerification}
                disabled={loading}
              >
                Resend Verification Email
              </button>

              <button
                type="button"
                className="th-invite-text-button"
                onClick={handleSwitchAccount}
                disabled={loading}
              >
                Use a Different Account
              </button>
            </div>
          )}

          {authReady && step === 3 && (
            <div className="th-invite-stage">
              <div className="th-invite-stage-icon">
                <ShieldCheck size={30} />
              </div>
              <h2>Ready to Join!</h2>
              <p className="th-invite-section-desc">
                Your email is verified. Accept the invitation
                to activate your administrator account.
              </p>

              <div className="th-invite-email-box">
                <CheckCircle2 size={17} />
                {currentUser?.email}
              </div>

              <button
                type="button"
                className="th-invite-primary th-invite-full"
                onClick={handleAccept}
                disabled={
                  loading || !invitationId || !token
                }
              >
                <ShieldCheck size={18} />
                {loading
                  ? "Processing..."
                  : "Accept Invitation"}
              </button>

              <button
                type="button"
                className="th-invite-text-button"
                onClick={handleSwitchAccount}
                disabled={loading}
              >
                Use a Different Account
              </button>
            </div>
          )}

          {accepted && (
            <div className="th-invite-stage">
              <div className="th-invite-success-icon">
                <CheckCircle2 size={42} />
              </div>
              <h2>Invitation Accepted!</h2>
              <p className="th-invite-section-desc">
                Your administrator account is ready.
                You can now sign in to the Admin Website.
              </p>

              <a
                href="/"
                className="th-invite-primary th-invite-full"
              >
                Go to Admin Login
                <ArrowRight size={18} />
              </a>
            </div>
          )}

          {message && (
            <p className="th-invite-message" role="status">
              {message}
            </p>
          )}

          {error && (
            <div className="th-invite-error" role="alert">
              {error}
            </div>
          )}
        </div>

        <footer className="th-invite-footer">
          <LockKeyhole size={14} />
          Secure invitation · Expires in 48 hours
        </footer>
      </section>

      <p className="th-invite-bottom">
        © 2026 Trash Hunt Administration
      </p>
    </main>
  );
}
