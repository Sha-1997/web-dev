"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();

  const isCalled = useRef(false);

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }

    if (isCalled.current) return;
    isCalled.current = true;

    async function verify() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        const response = await fetch(
          `${apiUrl}/api/v1/auth/verify-email`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
          }
        );

        const data = await response.json();

        if (response.ok) {
          setStatus("success");
          setMessage(
            data.message ||
              "Email verified successfully. Account is now active."
          );
        } else {
          setStatus("error");
          setMessage(
            data.error?.message ||
              data.message ||
              "Email verification failed."
          );
        }
      } catch (err) {
        setStatus("error");
        setMessage(
          "Network error. Please check if the backend server is running."
        );
      }
    }

    verify();
  }, [token]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[hsl(210,40%,96.1%)] p-6">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center space-y-6 border border-[hsl(214.3,31.8%,91.4%)]">

        {status === "loading" && (
          <div className="space-y-4">
            <div className="inline-block animate-spin text-4xl">⏳</div>
            <h1 className="text-xl font-bold text-[hsl(222.2,84%,4.9%)]">
              Verifying your email...
            </h1>
            <p className="text-sm text-[hsl(215.4,16.3%,46.9%)]">
              Please wait while we activate your account.
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-4">
            <span className="text-4xl">🎉</span>

            <h1 className="text-2xl font-bold text-emerald-600">
              Verification Successful!
            </h1>

            <p className="text-sm text-[hsl(215.4,16.3%,46.9%)]">
              {message}
            </p>

            <button
              onClick={() => router.push("/login")}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all shadow-md"
            >
              Go to Login
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <span className="text-4xl">⚠️</span>

            <h1 className="text-2xl font-bold text-red-600">
              Verification Failed
            </h1>

            <p className="text-sm text-[hsl(215.4,16.3%,46.9%)]">
              {message}
            </p>

            <button
              onClick={() => router.push("/login")}
              className="w-full py-2.5 px-4 bg-gray-800 hover:bg-gray-900 text-white font-semibold rounded-xl transition-all shadow-md"
            >
              Back to Login
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-xl">Verifying your email...</div>
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}