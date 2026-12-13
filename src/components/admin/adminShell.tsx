"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { ShieldCheck } from "lucide-react";

import {
  LayoutDashboard,
  PanelsTopLeft,
  Leaf,
  LogOut,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import "@/styles/admin.css";

interface AdminShellProps {
  children: ReactNode;
  adminName: string;
  adminRole: string;
}

export default function AdminShell({
  children,
  adminName,
  adminRole,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);

  const isDashboard = pathname.startsWith("/dashboard");
  const isManagement = pathname.startsWith("/management");
  const isAdministrators = pathname.startsWith("/administrators");

  const displayName = adminName?.trim() || "Administrator";

  const initial =
    displayName.charAt(0).toUpperCase() || "A";

  // Log out from Firebase and clear the server session.
  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/session", {
        method: "DELETE",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error(
          "Unable to clear administrator session"
        );
      }

      await signOut(auth);

      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);

      alert("Could not sign out. Please try again.");

      setLoggingOut(false);
    }
  }

  return (
    <div className="th-app">
      {/* Left sidebar */}
      <aside className="th-sidebar">
        {/* Logo */}
        <Link
          href="/dashboard"
          className="th-brand"
          aria-label="Trash Hunt Dashboard"
        >
          <span className="th-brand-icon">
            <Leaf size={23} />
          </span>

          <strong>Trash Hunt</strong>

          <small>ADMIN</small>
        </Link>

        {/* Navigation heading */}
        <div className="th-nav-label">
          WORKSPACE
        </div>

        {/* Navigation links */}
        <nav
          className="th-nav"
          aria-label="Admin navigation"
        >
          <Link
            href="/dashboard"
            className={isDashboard ? "active" : ""}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </Link>

          <Link
            href="/management"
            className={isManagement ? "active" : ""}
          >
            <PanelsTopLeft size={18} />
            Management
          </Link>
          <Link
            href="/administrators"
            className={isAdministrators ? "active" : ""}
          >
            <ShieldCheck size={18} />
            Administrators
          </Link>
        </nav>

        {/* Bottom-left administrator profile */}
        <div className="th-sidebar-bottom">
          <button
            type="button"
            className="th-logout"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Sign out"
          >
            <span className="th-avatar">
              {initial}
            </span>

            <span className="th-profile-text">
              <strong>
                {displayName}
              </strong>

              <small>
                {loggingOut
                  ? "Signing out..."
                  : adminRole === "super_admin"
                    ? "Super Admin"
                    : "Administrator"}
              </small>
            </span>

            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {/* Main page */}
      <div className="th-main">
        {/* Top header - no Admin workspace profile */}
        <header className="th-header">
          <div>
            Workspace

            <span className="th-breadcrumb-separator">
              /
            </span>

            <strong>
              {isDashboard
                ? "Dashboard"
                : isManagement
                ? "Management"
                : "Administrators"}
            </strong>
          </div>
        </header>

        {/* Dashboard / Management content */}
        <main className="th-content">
          {children}
        </main>

        {/* Footer */}
        <footer className="th-footer">
          <span>Trash Hunt Admin</span>

          <span>Make every action count.</span>
        </footer>
      </div>
    </div>
  );
}
