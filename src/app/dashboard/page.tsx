'use client';

import React, { useEffect, useState } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  Button,
  Toast,
} from '../../components/SharedUI';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/app/utils/apiFetch';

// ============================================================
// TYPES
// ============================================================

interface Activity {
  id: string;
  action: string;
  description: string;
  timestamp: string;
}

interface Session {
  id?: string;
  userId?: string;
  createdAt?: string;
  expiresAt?: string;
  lastUsedAt?: string;
  userAgent?: string;
  ipAddress?: string;
  revokedAt?: string | null;
}

interface SessionResponse {
  success?: boolean;
  sessions?: Session[];
  data?: Session[];
  message?: string;
}

// ============================================================
// COMPONENT
// ============================================================

export default function CoreDashboardPage() {
  const router = useRouter();

  // ============================================================
  // STATE
  // ============================================================

  const [membershipStatus] = useState<string>('ACTIVE');

  const [founderNumber, setFounderNumber] =
    useState<string>('');

  const [currentPlan] = useState<string>(
    'Founder Tier Launch Offer',
  );

  const [pricePaid] =
    useState<string>('49.00 AED');

  const [nextRenewal] =
    useState<string>('July 12, 2029');

  const [toastMessage, setToastMessage] =
    useState<string | null>(null);

  const [toastType, setToastType] =
    useState<'success' | 'error' | 'info'>(
      'success',
    );

  const [isCheckingSession, setIsCheckingSession] =
    useState<boolean>(true);

  const [isLoggingOut, setIsLoggingOut] =
    useState<boolean>(false);

  const [sessions, setSessions] =
    useState<Session[]>([]);

  // ============================================================
  // API BASE URL
  // ============================================================

  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    'https://dev.api.ecosystem.jovianex.com';

  // ============================================================
  // TOAST
  // ============================================================

  const triggerToast = (
    msg: string,
    type:
      | 'success'
      | 'error'
      | 'info' = 'success',
  ) => {
    setToastMessage(msg);
    setToastType(type);
  };

  // ============================================================
  // CHECK AUTHENTICATED SESSION
  // ============================================================

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        setIsCheckingSession(true);

        const response = await fetch(
          `${API_BASE_URL}/api/v1/auth/sessions`,
          {
            method: 'GET',

            // IMPORTANT:
            // Sends HttpOnly cookies to API.
            credentials: 'include',

            headers: {
              Accept: 'application/json',
            },

            // Prevent browser from caching auth response.
            cache: 'no-store',
          },
        );

        if (!mounted) {
          return;
        }

        // ======================================================
        // UNAUTHENTICATED
        // ======================================================

        if (response.status === 401) {
          router.replace('/login');
          return;
        }

        // ======================================================
        // OTHER API ERROR
        // ======================================================

        if (!response.ok) {
          throw new Error(
            `Session check failed with status ${response.status}`,
          );
        }

        // ======================================================
        // READ RESPONSE
        // ======================================================

        const data = await response.json();

        console.log(
          'Authenticated session response:',
          data,
        );

        // ======================================================
        // HANDLE DIFFERENT POSSIBLE RESPONSE SHAPES
        // ======================================================

        let activeSessions: Session[] = [];

        if (Array.isArray(data)) {
          activeSessions = data;
        } else if (
          Array.isArray(data?.sessions)
        ) {
          activeSessions = data.sessions;
        } else if (
          Array.isArray(data?.data)
        ) {
          activeSessions = data.data;
        }

        if (mounted) {
          setSessions(activeSessions);
        }

        // ======================================================
        // FOUNDER ID
        // ======================================================
        //
        // /auth/sessions does NOT necessarily return founderId.
        // Therefore don't overwrite it with undefined.
        //
        // If your sessions API eventually returns user data,
        // this will automatically pick it up.
        //

        const founderId =
          data?.founderId ||
          data?.user?.founderId ||
          data?.data?.founderId;

        if (founderId && mounted) {
          setFounderNumber(founderId);
        }

        // ======================================================
        // SUCCESS
        // ======================================================

        if (mounted) {
          triggerToast(
            'Secure session verified.',
            'success',
          );
        }
      } catch (error) {
        console.error(
          'Authentication/session check failed:',
          error,
        );

        if (mounted) {
          triggerToast(
            'Your session has expired. Please login again.',
            'error',
          );

          setTimeout(() => {
            if (mounted) {
              router.replace('/login');
            }
          }, 800);
        }
      } finally {
        if (mounted) {
          setIsCheckingSession(false);
        }
      }
    };

    checkSession();

    return () => {
      mounted = false;
    };
  }, [API_BASE_URL, router]);

  // ============================================================
  // LOGOUT
  // ============================================================

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    try {
      setIsLoggingOut(true);

      triggerToast(
        'Terminating session...',
        'info',
      );

const response = await apiFetch(
  '/auth/logout',
  {
    method: 'POST',
    cache: 'no-store',
  },
);

      // ========================================================
      // SUCCESS
      // ========================================================

      if (response.ok) {
        triggerToast(
          'Session terminated successfully.',
          'success',
        );
      }

      // ========================================================
      // ALREADY EXPIRED
      // ========================================================

      else if (response.status === 401) {
        triggerToast(
          'Session already expired.',
          'info',
        );
      }

      // ========================================================
      // OTHER ERROR
      // ========================================================

      else {
        throw new Error(
          `Logout failed with status ${response.status}`,
        );
      }
    } catch (error) {
      console.error(
        'Logout request failed:',
        error,
      );

      triggerToast(
        'Unable to contact the server. Redirecting to login.',
        'error',
      );
    } finally {
      // Backend clears HttpOnly cookies.
      //
      // We do NOT touch localStorage because tokens
      // are not stored there.

      setTimeout(() => {
        router.replace('/login');
      }, 700);
    }
  };

  // ============================================================
  // PORTAL REDIRECT
  // ============================================================

  const handlePortalRedirect = (
    role: 'candidate' | 'employer',
  ) => {
    triggerToast(
      `Routing session to the ${role} portal console...`,
      'info',
    );

    setTimeout(() => {
      router.push(`/${role}`);
    }, 500);
  };

  // ============================================================
  // VERIFY SESSION
  // ============================================================

  const handleVerifySession = async () => {
    try {
      triggerToast(
        'Verifying secure session...',
        'info',
      );

      const response = await fetch(
        `${API_BASE_URL}/api/v1/auth/sessions`,
        {
          method: 'GET',

          credentials: 'include',

          headers: {
            Accept: 'application/json',
          },

          cache: 'no-store',
        },
      );

      // ========================================================
      // EXPIRED
      // ========================================================

      if (response.status === 401) {
        triggerToast(
          'Session expired. Redirecting to login...',
          'error',
        );

        setTimeout(() => {
          router.replace('/login');
        }, 700);

        return;
      }

      // ========================================================
      // OTHER ERROR
      // ========================================================

      if (!response.ok) {
        throw new Error(
          `Session verification failed: ${response.status}`,
        );
      }

      // ========================================================
      // READ SESSIONS
      // ========================================================

      const data = await response.json();

      let activeSessions: Session[] = [];

      if (Array.isArray(data)) {
        activeSessions = data;
      } else if (
        Array.isArray(data?.sessions)
      ) {
        activeSessions = data.sessions;
      } else if (
        Array.isArray(data?.data)
      ) {
        activeSessions = data.data;
      }

      setSessions(activeSessions);

      triggerToast(
        'Secure session verified successfully.',
        'success',
      );
    } catch (error) {
      console.error(
        'Session verification error:',
        error,
      );

      triggerToast(
        'Unable to verify session.',
        'error',
      );
    }
  };

  // ============================================================
  // ACTIVITY DATA
  // ============================================================

  const [activities] =
    useState<Activity[]>([
      {
        id: '1',
        action: 'SSO_LOGIN',
        description:
          'Successfully logged in via secure SSO OTP gateway',
        timestamp: 'Just now',
      },
      {
        id: '2',
        action: 'MEMBERSHIP_UPGRADE',
        description:
          'Founder Tier Launch Offer payment processed. UAE VAT (5%) applied.',
        timestamp: '2 hours ago',
      },
      {
        id: '3',
        action: 'PROFILE_SYNC',
        description:
          'Skills snapshot index parsed from candidate profile details',
        timestamp: '1 day ago',
      },
    ]);

  // ============================================================
  // LOADING SCREEN
  // ============================================================

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[hsl(210,40%,96.1%)] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-[hsl(214.3,31.8%,91.4%)] shadow-sm p-8 text-center max-w-md w-full">
          <div className="text-3xl mb-4">
            🔐
          </div>

          <h2 className="text-lg font-semibold text-[hsl(222.2,84%,4.9%)]">
            Verifying secure session
          </h2>

          <p className="text-sm text-[hsl(215.4,16.3%,46.9%)] mt-2">
            Please wait while we verify your
            authentication session.
          </p>

          <div className="mt-5 text-xs text-[hsl(215.4,16.3%,46.9%)]">
            Secure HttpOnly authentication
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // DASHBOARD
  // ============================================================

  return (
    <div className="min-h-screen bg-[hsl(210,40%,96.1%)] p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* ======================================================
            TOP BAR
        ====================================================== */}

        <header className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-[hsl(214.3,31.8%,91.4%)] gap-4">

          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">
                🚀
              </span>

              <h1 className="text-2xl font-bold text-[hsl(222.2,84%,4.9%)]">
                JovianeX Ecosystem Hub
              </h1>
            </div>

            <p className="text-sm text-[hsl(215.4,16.3%,46.9%)] mt-1">
              Unified access, settings telemetry,
              and membership dashboard
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[hsl(142.1,70.6%,45.3%)] text-white">
              ● Active Connection
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={handleVerifySession}
            >
              Verify Session
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut
                ? 'Logging out...'
                : 'Logout'}
            </Button>
          </div>
        </header>

        {/* ======================================================
            WELCOME BANNER
        ====================================================== */}

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">

          <div className="flex items-center gap-3">
            <span className="text-xl">
              🎉
            </span>

            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Welcome, Founder Member!
              </p>

              <p className="text-xs text-emerald-800">
                Your price-lock guarantee
                (49 AED/yr) is active for
                the next 3 years.
              </p>
            </div>
          </div>

          <span className="text-xs font-mono bg-emerald-100 text-emerald-900 px-2 py-1 rounded border border-emerald-200">
            Founder ID:{' '}
            {founderNumber || 'Loading...'}
          </span>
        </div>

        {/* ======================================================
            METRICS
        ====================================================== */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* ====================================================
              MEMBERSHIP
          ==================================================== */}

          <Card>
            <CardHeader>
              <CardTitle>
                Membership Details
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">

              <div className="flex justify-between items-center py-2 border-b border-[hsl(214.3,31.8%,91.4%)]">
                <span className="text-xs text-[hsl(215.4,16.3%,46.9%)]">
                  Status
                </span>

                <span className="text-sm font-semibold text-[hsl(142.1,70.6%,45.3%)]">
                  {membershipStatus}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-[hsl(214.3,31.8%,91.4%)]">
                <span className="text-xs text-[hsl(215.4,16.3%,46.9%)]">
                  Active Tier
                </span>

                <span className="text-sm font-semibold text-[hsl(222.2,84%,4.9%)]">
                  {currentPlan}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-[hsl(214.3,31.8%,91.4%)]">
                <span className="text-xs text-[hsl(215.4,16.3%,46.9%)]">
                  Amount Billed
                </span>

                <span className="text-sm font-semibold text-[hsl(222.2,84%,4.9%)]">
                  {pricePaid}
                </span>
              </div>

              <div className="flex justify-between items-center py-2">
                <span className="text-xs text-[hsl(215.4,16.3%,46.9%)]">
                  Next Auto-Renewal
                </span>

                <span className="text-sm font-semibold text-[hsl(222.2,84%,4.9%)]">
                  {nextRenewal}
                </span>
              </div>

            </CardContent>

            <CardFooter className="flex justify-between gap-2">

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  triggerToast(
                    'Invoice download triggered.',
                    'success',
                  )
                }
              >
                Invoice PDF
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  triggerToast(
                    'Billing configurations synced.',
                    'info',
                  )
                }
              >
                Manage Stripe
              </Button>

            </CardFooter>
          </Card>

          {/* ====================================================
              PORTALS
          ==================================================== */}

          <Card className="md:col-span-2">

            <CardHeader>
              <CardTitle>
                Dynamic Modules Routing
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">

              <p className="text-sm text-[hsl(215.4,16.3%,46.9%)]">
                Access your candidate profiles,
                search job postings, compile parsed
                resume fields, or transition into
                employer/organization recruiter views.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* ==================================================
                    CANDIDATE
                ================================================== */}

                <div className="border border-[hsl(214.3,31.8%,91.4%)] rounded-xl p-4 hover:shadow-md transition-all space-y-3 bg-white">

                  <div className="flex items-center gap-2">
                    <span className="text-xl">
                      👨‍💻
                    </span>

                    <h4 className="font-semibold text-sm text-[hsl(222.2,84%,4.9%)]">
                      Candidate Portal
                    </h4>
                  </div>

                  <p className="text-xs text-[hsl(215.4,16.3%,46.9%)]">
                    Upload resumes, check ATS
                    compatibility scores, and match
                    open jobs.
                  </p>

                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() =>
                      handlePortalRedirect(
                        'candidate',
                      )
                    }
                  >
                    Enter Candidate Portal
                  </Button>

                </div>

                {/* ==================================================
                    EMPLOYER
                ================================================== */}

                <div className="border border-[hsl(214.3,31.8%,91.4%)] rounded-xl p-4 hover:shadow-md transition-all space-y-3 bg-white">

                  <div className="flex items-center gap-2">
                    <span className="text-xl">
                      🏢
                    </span>

                    <h4 className="font-semibold text-sm text-[hsl(222.2,84%,4.9%)]">
                      Employer Portal
                    </h4>
                  </div>

                  <p className="text-xs text-[hsl(215.4,16.3%,46.9%)]">
                    Create organization listings,
                    post jobs, and manage candidate
                    workflows.
                  </p>

                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() =>
                      handlePortalRedirect(
                        'employer',
                      )
                    }
                  >
                    Enter Employer Portal
                  </Button>

                </div>

              </div>
            </CardContent>
          </Card>
        </div>

        {/* ======================================================
            SESSION STATUS
        ====================================================== */}

        <Card>
          <CardHeader>
            <CardTitle>
              Active Sessions
            </CardTitle>
          </CardHeader>

          <CardContent>

            {sessions.length === 0 ? (
              <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                <p className="text-sm text-gray-600">
                  Your authentication session is
                  active.
                </p>
              </div>
            ) : (
              <div className="space-y-3">

                {sessions.map(
                  (session, index) => (
                    <div
                      key={
                        session.id ||
                        `${session.userId}-${index}`
                      }
                      className="p-4 rounded-lg border border-[hsl(214.3,31.8%,91.4%)] bg-white"
                    >

                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">

                        <div>
                          <p className="text-sm font-semibold text-[hsl(222.2,84%,4.9%)]">
                            Session{' '}
                            {index + 1}
                          </p>

                          {session.userAgent && (
                            <p className="text-xs text-gray-500 mt-1 break-all">
                              {session.userAgent}
                            </p>
                          )}
                        </div>

                        <span className="text-xs font-semibold text-emerald-600">
                          ● Active
                        </span>

                      </div>

                    </div>
                  ),
                )}

              </div>
            )}

          </CardContent>
        </Card>

        {/* ======================================================
            AUDIT LOGS
        ====================================================== */}

        <Card>

          <CardHeader>
            <CardTitle>
              Session History & Audit Logs
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0">

            <div className="divide-y divide-[hsl(214.3,31.8%,91.4%)]">

              {activities.map(
                (activity) => (
                  <div
                    key={activity.id}
                    className="p-4 flex items-start justify-between gap-4"
                  >

                    <div className="space-y-1">

                      <div className="flex items-center gap-2 flex-wrap">

                        <span className="text-xs font-mono bg-gray-100 text-gray-800 px-2 py-0.5 rounded border border-gray-200">
                          {activity.action}
                        </span>

                        <span className="text-xs text-[hsl(215.4,16.3%,46.9%)]">
                          {activity.timestamp}
                        </span>

                      </div>

                      <p className="text-sm text-[hsl(222.2,84%,4.9%)]">
                        {activity.description}
                      </p>

                    </div>

                    <span className="text-emerald-500 font-semibold text-sm whitespace-nowrap">
                      ✔ Verified
                    </span>

                  </div>
                ),
              )}

            </div>

          </CardContent>
        </Card>

      </div>

      {/* ========================================================
          TOAST
      ======================================================== */}

      {toastMessage && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() =>
            setToastMessage(null)
          }
        />
      )}
    </div>
  );
}