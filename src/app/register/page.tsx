"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "../utils/apiFetch";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("United Arab Emirates");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  
  // Confirmation Modal State
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // 1. Initial Validation when clicking Register
  const handleRegisterClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password || !confirmPassword || !country) {
      setError("Please fill in all fields.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreeTerms) {
      setError("Please accept the Terms & Conditions.");
      return;
    }
    setError("");
    // Open Confirmation Box instead of submitting directly
    setShowConfirmModal(true);
  };

  // 2. Final API Call after user confirms in the modal
  const handleConfirmedSubmit = async () => {
    setShowConfirmModal(false);
    setIsLoading(true);

    try {
      const response = await apiFetch("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          country,
          password,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Registration failed. Try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f111a] px-4 font-sans text-white relative">
      <div className="w-full max-w-md rounded-2xl border border-[#2e354f] bg-[#181b28]/80 p-8 shadow-2xl backdrop-blur-md">
        
        {/* Header */}
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Create Account
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Join the JovianeX Digital Ecosystem
          </p>
        </div>

        {/* Success Alert */}
        {success && (
          <div className="mb-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-sm text-emerald-400">
            Registration successful! Redirecting to sign in...
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-4 rounded-lg bg-rose-500/10 border border-rose-500/20 p-3 text-sm text-rose-400">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleRegisterClick} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-2.5 text-sm placeholder-gray-600 outline-none transition focus:border-indigo-500 text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-2.5 text-sm placeholder-gray-600 outline-none transition focus:border-indigo-500 text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Country
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="United Arab Emirates"
              className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-2.5 text-sm placeholder-gray-600 outline-none transition focus:border-indigo-500 text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-2.5 text-sm placeholder-gray-600 outline-none transition focus:border-indigo-500 text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-2.5 text-sm placeholder-gray-600 outline-none transition focus:border-indigo-500 text-white"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="agree"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="h-4 w-4 rounded border-[#2e354f] bg-[#0f111a] accent-indigo-500 outline-none"
            />
            <label htmlFor="agree" className="ml-2 text-sm text-gray-400 select-none">
              I agree to the Terms & Conditions
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading || success}
            className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-semibold tracking-wide text-white transition hover:bg-indigo-500 focus:outline-none disabled:opacity-50"
          >
            {isLoading ? "Creating Account..." : "Register"}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link href="/login" className="text-indigo-400 hover:underline">
            Sign In
          </Link>
        </div>
      </div>

      {/* Confirmation Modal Popup */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#2e354f] bg-[#181b28] p-6 shadow-2xl text-center">
            <h3 className="text-xl font-bold text-white mb-2">Confirm Registration</h3>
            <p className="text-sm text-gray-400 mb-6">
              Are you sure you want to create your account with the provided details?
            </p>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="w-1/2 rounded-lg border border-[#2e354f] bg-[#0f111a] py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-[#2e354f]/50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmedSubmit}
                className="w-1/2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}