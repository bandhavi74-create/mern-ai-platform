import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import authService from '../../services/authService';
import { ROUTES } from '../../utils/constants';

const OTPVerify = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || '';

  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Redirect if no email in state
  useEffect(() => {
    if (!email) {
      navigate(ROUTES.REGISTER, { replace: true });
    }
  }, [email, navigate]);

  // Resend countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const id = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(id);
  }, [countdown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error('Please enter the 6-digit code.');
      return;
    }
    setIsVerifying(true);
    try {
      await authService.verifyEmail({ email, otp });
      toast.success('Email verified! You can now sign in.');
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid or expired code.';
      toast.error(message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      await authService.resendOtp({ email });
      toast.success('A new code has been sent to your email.');
      setCountdown(60);
    } catch (err) {
      const message = err.response?.data?.message || 'Could not resend code.';
      toast.error(message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Verify your email</h1>
        <p className="mt-2 text-sm text-gray-600">
          We sent a 6-digit code to{' '}
          <span className="font-semibold text-gray-800">{email}</span>
        </p>
      </div>

      <form onSubmit={handleVerify} className="card space-y-5">
        <div>
          <label htmlFor="otp" className="mb-1 block text-sm font-medium text-gray-700">
            Verification code
          </label>
          <input
            id="otp"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="input text-center text-2xl tracking-[0.5em]"
            autoFocus
          />
        </div>

        <button
          type="submit"
          disabled={isVerifying || otp.length !== 6}
          className="btn-primary w-full"
        >
          {isVerifying ? 'Verifying…' : 'Verify email'}
        </button>

        <p className="text-center text-sm text-gray-500">
          Didn&apos;t receive a code?{' '}
          {countdown > 0 ? (
            <span className="text-gray-400">Resend in {countdown}s</span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="font-medium text-primary-600 hover:text-primary-500 disabled:opacity-50"
            >
              {isResending ? 'Sending…' : 'Resend code'}
            </button>
          )}
        </p>

        <p className="text-center text-sm text-gray-500">
          <Link to={ROUTES.LOGIN} className="font-medium text-primary-600 hover:text-primary-500">
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  );
};

export default OTPVerify;
