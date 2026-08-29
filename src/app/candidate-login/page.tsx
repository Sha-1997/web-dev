'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleLogin } from '@react-oauth/google';

import GoogleProvider from '@/components/providers/GoogleProvider';
import AppleProvider from '@/components/providers/AppleProvider';

import { apiFetch } from '../utils/apiFetch';

declare global {
  interface Window {
    AppleID: any;
  }
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  'https://dev.api.ecosystem.jovianex.com';

const API_BASE_URL = `${API_URL}/api/v1`;

type LoginMethod = 'email' | 'mobile';

function CandidateLoginPage() {
  const router = useRouter();

  // ============================================================
  // STATE
  // ============================================================

  const [appleLoaded, setAppleLoaded] = useState(false);

  const [method, setMethod] = useState<LoginMethod>('email');

  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');

  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');


  // ============================================================


  // ============================================================
  // APPLE SDK
  // ============================================================

  useEffect(() => {
    const script = document.createElement('script');

    script.src =
      'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid.auth.js';

    script.async = true;

    script.onload = () => {
      console.log('🍎 Apple SDK loaded');

      if (window.AppleID) {
        window.AppleID.auth.init({
          clientId:
            process.env.NEXT_PUBLIC_APPLE_CLIENT_ID,

          scope: 'name email',

          redirectURI:
            window.location.origin,

          usePopup: true,
        });

        setAppleLoaded(true);
      }
    };

    script.onerror = () => {
      console.error(
        '❌ Apple SDK loading failed',
      );
    };

    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  // ============================================================
  // OTP TIMER
  // ============================================================

  useEffect(() => {
    if (otpTimer <= 0) {
      return;
    }

    const interval = setInterval(() => {
      setOtpTimer((previous) => {
        if (previous <= 1) {
          clearInterval(interval);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [otpTimer]);

  // ============================================================
  // CLEAR MESSAGES
  // ============================================================

  const clearMessages = () => {
    setError('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  // ============================================================
  // SEND EMAIL OTP
  // ============================================================

  async function sendEmailOtp() {
    if (!email.trim()) {
      setErrorMessage(
        'Please enter your email address.',
      );

      return;
    }

    try {
      setLoading(true);
      clearMessages();

      const response = await apiFetch(
        '/auth/send-email-otp',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          credentials: 'include',

          body: JSON.stringify({
            email: email.trim(),
          }),
        },
      );

      const data = await response.json();

      console.log(
        '📧 SEND EMAIL OTP RESPONSE:',
        data,
      );

      if (!response.ok) {
        setErrorMessage(
          data?.message ||
            data?.error?.message ||
            'OTP sending failed.',
        );

        const match =
          data?.message?.match(/\d+/);

        if (match) {
          setOtpTimer(Number(match[0]));
        }

        return;
      }

      setOtpSent(true);

      setSuccessMessage(
        'OTP sent successfully.',
      );

      // ========================================================
      // RESEND TIMER
      // ========================================================

      if (data?.resendAvailableAt) {
        const resendTime = new Date(
          data.resendAvailableAt,
        ).getTime();

        const seconds = Math.max(
          0,
          Math.ceil(
            (resendTime - Date.now()) / 1000,
          ),
        );

        setOtpTimer(seconds);
      } else {
        setOtpTimer(60);
      }
    } catch (error) {
      console.error(
        '❌ Send email OTP error:',
        error,
      );

      setErrorMessage(
        'Something went wrong while sending OTP.',
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // VERIFY EMAIL OTP
  // ============================================================

  async function verifyEmailOtp() {
    if (!otp.trim()) {
      setErrorMessage(
        'Please enter the OTP.',
      );

      return;
    }

    try {
      setLoading(true);
      clearMessages();

      const response = await apiFetch(
        '/auth/candidate-login',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          credentials: 'include',

          body: JSON.stringify({
            provider: 'EMAIL_OTP',
            email: email.trim(),
            otp: otp.trim(),
          }),
        },
      );

      const data = await response.json();

      console.log(
        '📧 EMAIL OTP LOGIN RESPONSE:',
        data,
      );

      if (!response.ok) {
        setErrorMessage(
          data?.message ||
            data?.error?.message ||
            'Invalid OTP.',
        );

        return;
      }

      // ========================================================
      // SUCCESS
      // ========================================================
      //
      // Backend has already created the session and
      // sent the HttpOnly cookie through Set-Cookie.
      //
      // NOTHING is stored in localStorage.
      //
      // ========================================================

      console.log(
        '✅ Candidate email OTP login successful.',
      );

      setSuccessMessage(
        'Login successful. Redirecting...',
      );

      router.replace('/candidate');
    } catch (error) {
      console.error(
        '❌ Email OTP verification error:',
        error,
      );

      setErrorMessage(
        'Verification failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // SEND MOBILE OTP
  // ============================================================

  async function sendMobileOtp() {
    if (!mobile.trim()) {
      setErrorMessage(
        'Please enter your mobile number.',
      );

      return;
    }

    try {
      setLoading(true);
      clearMessages();

      const response = await apiFetch(
        '/auth/send-mobile-otp',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          credentials: 'include',

          body: JSON.stringify({
            mobile: mobile.trim(),
          }),
        },
      );

      const data = await response.json();

      console.log(
        '📱 SEND MOBILE OTP RESPONSE:',
        data,
      );

      if (!response.ok) {
        setErrorMessage(
          data?.message ||
            data?.error?.message ||
            'Mobile OTP failed.',
        );

        return;
      }

      setOtpSent(true);

      setSuccessMessage(
        'OTP sent successfully.',
      );

      // ========================================================
      // RESEND TIMER
      // ========================================================

      if (data?.resendAvailableAt) {
        const resendTime = new Date(
          data.resendAvailableAt,
        ).getTime();

        const seconds = Math.max(
          0,
          Math.ceil(
            (resendTime - Date.now()) / 1000,
          ),
        );

        setOtpTimer(seconds);
      } else {
        setOtpTimer(60);
      }
    } catch (error) {
      console.error(
        '❌ Send mobile OTP error:',
        error,
      );

      setErrorMessage(
        'Something went wrong while sending OTP.',
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // VERIFY MOBILE OTP
  // ============================================================

  async function verifyMobileOtp() {
    if (!otp.trim()) {
      setErrorMessage(
        'Please enter the OTP.',
      );

      return;
    }

    try {
      setLoading(true);
      clearMessages();

      const response = await apiFetch(
        '/auth/candidate-login',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          credentials: 'include',

          body: JSON.stringify({
            provider: 'MOBILE_OTP',
            mobile: mobile.trim(),
            otp: otp.trim(),
          }),
        },
      );

      const data = await response.json();

      console.log(
        '📱 MOBILE OTP LOGIN RESPONSE:',
        data,
      );

      if (!response.ok) {
        setErrorMessage(
          data?.message ||
            data?.error?.message ||
            'Mobile OTP failed.',
        );

        return;
      }

      console.log(
        '✅ Mobile candidate login successful.',
      );

      setSuccessMessage(
        'Login successful. Redirecting...',
      );

      // Backend HttpOnly cookie is already set.
      router.replace('/candidate');
    } catch (error) {
      console.error(
        '❌ Mobile OTP verification error:',
        error,
      );

      setErrorMessage(
        'Verification failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // GOOGLE LOGIN
  // ============================================================

  async function googleLoginSuccess(
    credentialResponse: any,
  ) {
    try {
      setLoading(true);
      clearMessages();

      const idToken =
        credentialResponse?.credential;

      if (!idToken) {
        setErrorMessage(
          'Google credential was not received.',
        );

        return;
      }

      const response = await apiFetch(
        '/auth/candidate-login',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          credentials: 'include',

          body: JSON.stringify({
            provider: 'GOOGLE',
            idToken,
          }),
        },
      );

      const data = await response.json();

      console.log(
        '🔵 GOOGLE LOGIN RESPONSE:',
        data,
      );

      if (!response.ok) {
        setErrorMessage(
          data?.message ||
            data?.error?.message ||
            'Google login failed.',
        );

        return;
      }

      console.log(
        '✅ Google candidate login successful.',
      );

      setSuccessMessage(
        'Login successful. Redirecting...',
      );

      // Backend creates HttpOnly session cookie.
      router.replace('/candidate');
    } catch (error) {
      console.error(
        '❌ Google login error:',
        error,
      );

      setErrorMessage(
        'Google login failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // APPLE LOGIN
  // ============================================================

  async function appleLogin() {
    try {
      clearMessages();

      if (!appleLoaded || !window.AppleID) {
        setError(
          'Apple Sign In is not loaded.',
        );

        return;
      }

      setLoading(true);

      const appleResponse =
        await window.AppleID.auth.signIn();

      console.log(
        '🍎 Apple response:',
        appleResponse,
      );

      const idToken =
        appleResponse?.authorization?.id_token;

      if (!idToken) {
        setError(
          'Apple credential was not received.',
        );

        return;
      }

      const response = await apiFetch(
        '/auth/candidate-login',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          credentials: 'include',

          body: JSON.stringify({
            provider: 'APPLE',
            idToken,
          }),
        },
      );

      const data = await response.json();

      console.log(
        '🍎 APPLE LOGIN RESPONSE:',
        data,
      );

      if (!response.ok) {
        setError(
          data?.message ||
            data?.error?.message ||
            'Apple login failed.',
        );

        return;
      }

      console.log(
        '✅ Apple candidate login successful.',
      );

      setSuccessMessage(
        'Login successful. Redirecting...',
      );

      // Backend creates HttpOnly session cookie.
      router.replace('/candidate');
    } catch (error) {
      console.error(
        '❌ Apple login error:',
        error,
      );

      setError(
        'Apple login failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // CHANGE LOGIN METHOD
  // ============================================================

  const changeMethod = (
    newMethod: LoginMethod,
  ) => {
    setMethod(newMethod);

    setOtpSent(false);
    setOtp('');
    setOtpTimer(0);

    clearMessages();
  };

  // ============================================================
  // LOADING SCREEN
  // ============================================================

 

  // ============================================================
  // LOGIN PAGE
  // ============================================================

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f111a] px-4 py-8 font-sans text-white">
      <div className="w-full max-w-md rounded-2xl border border-[#2e354f] bg-[#181b28]/80 p-8 shadow-2xl backdrop-blur-md">

        {/* HEADER */}

        <div className="mb-8 text-center">
          <h2 className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-3xl font-extrabold text-transparent">
            JovianeX
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Candidate Portal
          </p>
        </div>

        {/* LOGIN METHOD */}

        <div className="mb-6 flex rounded-lg bg-[#0f111a] p-1">
          <button
            type="button"
            onClick={() =>
              changeMethod('email')
            }
            disabled={loading}
            className={`flex-1 rounded-md py-2 text-sm transition ${
              method === 'email'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Email OTP
          </button>

          <button
            type="button"
            onClick={() =>
              changeMethod('mobile')
            }
            disabled={loading}
            className={`flex-1 rounded-md py-2 text-sm transition ${
              method === 'mobile'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Mobile OTP
          </button>
        </div>

        {/* EMAIL / MOBILE INPUT */}

        {method === 'email' ? (
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            disabled={loading || otpSent}
            autoComplete="email"
            className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-3 text-white outline-none focus:border-indigo-500 disabled:opacity-60"
          />
        ) : (
          <input
            type="tel"
            placeholder="Mobile Number"
            value={mobile}
            onChange={(event) =>
              setMobile(event.target.value)
            }
            disabled={loading || otpSent}
            autoComplete="tel"
            className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-3 text-white outline-none focus:border-indigo-500 disabled:opacity-60"
          />
        )}

        {/* OTP */}

        {otpSent && (
          <div>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(event) =>
                setOtp(event.target.value)
              }
              disabled={loading}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="mt-4 w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-3 text-white outline-none focus:border-indigo-500 disabled:opacity-60"
            />

            {otpTimer > 0 ? (
              <p className="mt-3 text-sm text-gray-400">
                Resend OTP in {otpTimer}s
              </p>
            ) : (
              <button
                type="button"
                onClick={
                  method === 'email'
                    ? sendEmailOtp
                    : sendMobileOtp
                }
                disabled={loading}
                className="mt-3 text-sm text-indigo-400 hover:text-indigo-300"
              >
                Resend OTP
              </button>
            )}
          </div>
        )}

        {/* ERROR */}

        {errorMessage && (
          <p className="mt-3 text-sm text-red-500">
            {errorMessage}
          </p>
        )}

        {/* SUCCESS */}

        {successMessage && (
          <p className="mt-3 text-sm text-green-500">
            {successMessage}
          </p>
        )}

        {/* GENERAL ERROR */}

        {error && (
          <p className="mt-3 text-sm text-red-400">
            {error}
          </p>
        )}

        {/* OTP BUTTON */}

        <button
          type="button"
          onClick={
            otpSent
              ? method === 'email'
                ? verifyEmailOtp
                : verifyMobileOtp
              : method === 'email'
                ? sendEmailOtp
                : sendMobileOtp
          }
          disabled={
            loading ||
            (!otpSent && otpTimer > 0)
          }
          className="mt-5 w-full rounded-lg bg-indigo-600 py-3 font-semibold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? 'Please wait...'
            : otpSent
              ? 'Verify OTP'
              : otpTimer > 0
                ? `Resend OTP in ${otpTimer}s`
                : 'Send OTP'}
        </button>

        {/* DIVIDER */}

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#2e354f]" />

          <span className="text-xs text-gray-500">
            OR
          </span>

          <div className="h-px flex-1 bg-[#2e354f]" />
        </div>

        {/* GOOGLE */}

        <div className="mt-4 flex w-full justify-center">
          <GoogleLogin
            onSuccess={googleLoginSuccess}
            onError={() =>
              setErrorMessage(
                'Google login failed.',
              )
            }
            width="350"
            theme="filled_black"
            size="large"
            text="signin_with"
            shape="rectangular"
          />
        </div>

        {/* APPLE */}

        <button
          type="button"
          onClick={appleLogin}
          disabled={loading}
          className="mt-4 w-full rounded-lg border border-gray-700 bg-black py-3 transition hover:bg-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
           Continue with Apple
        </button>
      </div>
    </div>
  );
}

// ============================================================
// PAGE WRAPPER
// ============================================================

export default function Page() {
  return (
    <GoogleProvider>
      <AppleProvider>
        <CandidateLoginPage />
      </AppleProvider>
    </GoogleProvider>
  );
}