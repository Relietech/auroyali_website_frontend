import React, { useState } from 'react';
import {
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Eye,
  EyeOff,
  KeyRound
} from 'lucide-react';
import {
  loginAdmin,
  requestAdminPasswordReset,
  verifyAdminResetCode,
  resetAdminPassword
} from '../../services/apiClient';

export function AdminLogin({ onSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'verify' | 'reset'
  const [email, setEmail] = useState('auroyali@auroville.org.in');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [devResetCode, setDevResetCode] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setError('');
    setSuccessMsg('');
    setMode(nextMode);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsSubmitting(true);

    try {
      const data = await loginAdmin(email.trim(), password);
      if (onSuccess) onSuccess(data.admin);
    } catch (err) {
      setError(err.message || 'Authentication failed. Check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsSubmitting(true);

    try {
      const res = await requestAdminPasswordReset(email.trim());
      const code = res?.data?.dev_reset_code || '';
      setDevResetCode(code);
      setResetCode('');
      setSuccessMsg(
        code
          ? `OTP generated (Dev OTP: ${code}). Please enter the 6-digit OTP below to continue.`
          : 'If an active account exists, a 6-digit OTP has been sent to your email.'
      );
      setMode('verify');
    } catch (err) {
      setError(err.message || 'Could not send OTP. Please check your email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!resetCode.trim()) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setIsSubmitting(true);

    try {
      await verifyAdminResetCode(email.trim(), resetCode.trim());
      setSuccessMsg('OTP verified. Please enter your new password below.');
      setMode('reset');
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await resetAdminPassword({
        email: email.trim(),
        code: resetCode.trim(),
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPassword('');
      setResetCode('');
      setNewPassword('');
      setConfirmPassword('');
      setDevResetCode('');
      setMode('login');
      setSuccessMsg(res?.message || 'Password updated successfully. You can now sign in.');
    } catch (err) {
      setError(err.message || 'Invalid or expired reset code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF7F2] text-[#2F1F13] flex items-center justify-center p-4 font-body selection:bg-[#B5532F] selection:text-white">
      <div className="w-full max-w-md bg-white border border-[#E5D7C5] rounded-3xl shadow-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#2F1F13] text-[#FAF7F2] flex items-center justify-center shadow-sm">
            {mode === 'login' ? <ShieldCheck size={22} /> : <KeyRound size={22} />}
          </div>
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B5532F] font-bold">
            AuroYali Studio Console
          </p>
          <h1 className="text-2xl font-display font-bold text-[#2F1F13]">
            {mode === 'login'
              ? 'Admin Sign In'
              : mode === 'forgot'
                ? 'Forgot Password'
                : mode === 'verify'
                  ? 'Verify OTP'
                  : 'Set New Password'}
          </h1>
          <p className="text-sm text-[#524336]">
            {mode === 'login'
              ? 'Authenticate with your studio credentials to manage projects, workshops, and inquiries.'
              : mode === 'forgot'
                ? 'Enter your admin email address to receive a 6-digit OTP.'
                : mode === 'verify'
                  ? 'Enter the 6-digit OTP to verify your identity before setting a new password.'
                  : 'Choose a new password for your admin account.'}
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase tracking-wider text-[#524336] font-semibold">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#865430]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="auroyali@auroville.org.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5D7C5] bg-[#FAF7F2]/60 focus:bg-white focus:border-[#B5532F] focus:outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-mono uppercase tracking-wider text-[#524336] font-semibold">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-xs font-mono text-[#B5532F] hover:underline font-semibold cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#865430]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E5D7C5] bg-[#FAF7F2]/60 focus:bg-white focus:border-[#B5532F] focus:outline-none text-sm font-sans placeholder:font-body placeholder:tracking-normal ${
                    !showPassword && password ? 'tracking-[0.2em]' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#865430] hover:text-[#2F1F13] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {import.meta.env.DEV && (
                <p className="text-[11px] font-mono text-[#865430]">
                  Dev password: <span className="font-bold text-[#2F1F13]">password</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-[#2F1F13] hover:bg-[#B5532F] disabled:opacity-60 text-[#FAF7F2] font-mono text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In to Console'}</span>
              {!isSubmitting && <ArrowRight size={15} />}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase tracking-wider text-[#524336] font-semibold">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#865430]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="auroyali@auroville.org.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5D7C5] bg-[#FAF7F2]/60 focus:bg-white focus:border-[#B5532F] focus:outline-none text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-[#B5532F] hover:bg-[#963A22] disabled:opacity-60 text-white font-mono text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{isSubmitting ? 'Sending Code...' : 'Send Reset Code'}</span>
              {!isSubmitting && <ArrowRight size={15} />}
            </button>

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full py-2 text-xs font-mono text-[#524336] hover:text-[#2F1F13] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back to Sign In</span>
            </button>
          </form>
        )}

        {mode === 'verify' && (
          <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase tracking-wider text-[#524336] font-semibold">
                6-Digit OTP
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E5D7C5] bg-[#FAF7F2]/60 focus:bg-white focus:border-[#B5532F] focus:outline-none text-sm font-mono tracking-widest text-center"
                autoFocus
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-[#B5532F] hover:bg-[#963A22] disabled:opacity-60 text-white font-mono text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{isSubmitting ? 'Verifying OTP...' : 'Verify OTP'}</span>
              {!isSubmitting && <ArrowRight size={15} />}
            </button>

            <div className="flex items-center justify-between text-xs font-mono">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-[#B5532F] hover:underline cursor-pointer"
              >
                Resend OTP
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-[#524336] hover:text-[#2F1F13] flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Back to Sign In</span>
              </button>
            </div>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase tracking-wider text-[#524336] font-semibold">
                New Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#865430]" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E5D7C5] bg-[#FAF7F2]/60 focus:bg-white focus:border-[#B5532F] focus:outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#865430] hover:text-[#2F1F13] cursor-pointer"
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase tracking-wider text-[#524336] font-semibold">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#865430]" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5D7C5] bg-[#FAF7F2]/60 focus:bg-white focus:border-[#B5532F] focus:outline-none text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-[#2F1F13] hover:bg-[#B5532F] disabled:opacity-60 text-[#FAF7F2] font-mono text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{isSubmitting ? 'Updating Password...' : 'Update Password'}</span>
              {!isSubmitting && <ArrowRight size={15} />}
            </button>

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full py-2 text-xs font-mono text-[#524336] hover:text-[#2F1F13] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back to Sign In</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default AdminLogin;
