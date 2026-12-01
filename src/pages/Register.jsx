import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Zap,
  Check,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const PasswordInput = ({
  id,
  name,
  label,
  placeholder,
  show,
  toggle,
  value,
  onChange,
}) => (
  <div>
    <label
      htmlFor={id}
      className="mb-2 block text-xs font-semibold text-white sm:text-sm"
    >
      {label}
    </label>

    <div className="flex min-h-12 items-center gap-2 rounded-xl border border-white/10 bg-[#11101C] px-3.5 transition focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500/10 sm:gap-3 sm:px-4">
      <LockKeyhole size={18} className="shrink-0 text-[#AAA3C1]" />

      <input
        id={id}
        type={show ? "text" : "password"}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="new-password"
        required
        minLength={6}
        className="h-12 min-w-0 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#77718D]"
      />

      <button
        type="button"
        onClick={toggle}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#AAA3C1] transition hover:bg-white/5 hover:text-white"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  </div>
);

const Register = () => {
  const navigate = useNavigate();
  const { signUp, loading: authLoading } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const passwordChecks = [
    {
      label: "At least 6 characters",
      valid: formData.password.length >= 6,
    },
    {
      label: "At least one uppercase letter",
      valid: /[A-Z]/.test(formData.password),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(formData.password),
    },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const fullName = formData.fullName.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();

    if (fullName.length < 2) {
      toast.error("Please enter your full name.");
      return;
    }

    if (!email) {
      toast.error("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    if (!/[A-Z]/.test(formData.password)) {
      toast.error("Password must contain an uppercase letter.");
      return;
    }

    if (!/[0-9]/.test(formData.password)) {
      toast.error("Password must contain at least one number.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }

    try {
      setLoading(true);

      const { user: registeredUser, session } = await signUp({
        fullName,
        email,
        password: formData.password,
        phone,
      });

      if (!registeredUser) {
        throw new Error("Registration could not be completed.");
      }

      if (session) {
        toast.success("Account created successfully!");
        navigate("/", { replace: true });
      } else {
        toast.success(
          "Account created! Please verify your email before logging in.",
          { duration: 6000 },
        );

        navigate("/login", { replace: true });
      }
    } catch (error) {
      console.error("Registration Error:", error);

      if (error.message?.toLowerCase().includes("already registered")) {
        toast.error("This email is already registered. Please login.");
      } else {
        toast.error(error.message || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-green-500/20 border-t-green-500" />
      </div>
    );
  }

  return (
    <section className="relative flex min-h-[75vh] items-center justify-center overflow-hidden px-3 py-8 sm:px-4 sm:py-12">
      {/* Background Effects */}
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-green-500/10 blur-[100px]" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-red-500/10 blur-[100px]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-2xl border border-white/10 bg-[#211B3B]/95 p-5 shadow-2xl backdrop-blur-xl sm:rounded-3xl sm:p-8">
          {/* Header */}
          <div className="mb-7 text-center">
            <Link
              to="/"
              aria-label="AI-SaleBD Home"
              className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-green-500 to-green-700 shadow-lg shadow-green-500/20 transition hover:scale-105 sm:h-16 sm:w-16"
            >
              <Zap size={31} className="fill-white text-white sm:size-[34px]" />
            </Link>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Create Account
            </h1>

            <p className="mx-auto mt-2 max-w-[280px] text-xs leading-6 text-[#AAA3C1] sm:max-w-none sm:text-sm">
              Join AI-SaleBD and explore your digital world.
            </p>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="register-name"
                className="mb-2 block text-xs font-semibold text-white sm:text-sm"
              >
                Full Name
              </label>

              <div className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-[#11101C] px-3.5 transition focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500/10 sm:px-4">
                <UserRound size={18} className="shrink-0 text-[#AAA3C1]" />

                <input
                  id="register-name"
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={100}
                  required
                  className="h-12 min-w-0 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#77718D]"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="register-email"
                className="mb-2 block text-xs font-semibold text-white sm:text-sm"
              >
                Email Address
              </label>

              <div className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-[#11101C] px-3.5 transition focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500/10 sm:px-4">
                <Mail size={18} className="shrink-0 text-[#AAA3C1]" />

                <input
                  id="register-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  autoComplete="email"
                  maxLength={120}
                  required
                  className="h-12 min-w-0 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#77718D]"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="register-phone"
                className="mb-2 block text-xs font-semibold text-white sm:text-sm"
              >
                Phone Number
                <span className="ml-1 font-normal text-[#77718D]">
                  (Optional)
                </span>
              </label>

              <div className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-[#11101C] px-3.5 transition focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-500/10 sm:px-4">
                <Phone size={18} className="shrink-0 text-[#AAA3C1]" />

                <input
                  id="register-phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="01XXXXXXXXX"
                  autoComplete="tel"
                  maxLength={20}
                  className="h-12 min-w-0 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#77718D]"
                />
              </div>
            </div>

            {/* Password */}
            <PasswordInput
              id="register-password"
              name="password"
              label="Password"
              placeholder="Create a password"
              show={showPassword}
              toggle={() => setShowPassword((prev) => !prev)}
              value={formData.password}
              onChange={handleChange}
            />

            {/* Password Strength */}
            {formData.password.length > 0 && (
              <div className="rounded-xl border border-white/5 bg-[#11101C] p-3.5">
                <p className="mb-3 text-xs font-semibold text-[#AAA3C1]">
                  Password Requirements
                </p>

                <div className="space-y-2.5">
                  {passwordChecks.map((check) => (
                    <div
                      key={check.label}
                      className="flex items-center gap-2.5 text-xs"
                    >
                      {check.valid ? (
                        <Check size={15} className="shrink-0 text-green-400" />
                      ) : (
                        <X size={15} className="shrink-0 text-[#77718D]" />
                      )}

                      <span
                        className={
                          check.valid ? "text-green-400" : "text-[#AAA3C1]"
                        }
                      >
                        {check.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Confirm Password */}
            <PasswordInput
              id="register-confirm-password"
              name="confirmPassword"
              label="Confirm Password"
              placeholder="Confirm your password"
              show={showConfirmPassword}
              toggle={() => setShowConfirmPassword((prev) => !prev)}
              value={formData.confirmPassword}
              onChange={handleChange}
            />

            {/* Password Match */}
            {formData.confirmPassword.length > 0 && (
              <div
                className={`flex items-center gap-2 text-xs font-medium ${
                  formData.password === formData.confirmPassword
                    ? "text-green-400"
                    : "text-red-400"
                }`}
                aria-live="polite"
              >
                {formData.password === formData.confirmPassword ? (
                  <>
                    <Check size={15} />
                    Passwords match
                  </>
                ) : (
                  <>
                    <X size={15} />
                    Passwords do not match
                  </>
                )}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-green-600 to-green-500 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-500/10 transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Please wait...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-6 border-t border-white/10 pt-5 text-center sm:mt-7 sm:pt-6">
            <p className="text-xs leading-6 text-[#AAA3C1] sm:text-sm">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-bold text-green-400 transition hover:text-white"
              >
                Login
              </Link>
            </p>
          </div>

          {/* Security */}
          <div className="mt-5 flex items-center justify-center gap-2 text-center text-[10px] text-[#77718D] sm:mt-6 sm:text-xs">
            <ShieldCheck size={15} className="shrink-0 text-green-400" />
            Secure account experience with AI-SaleBD
          </div>
        </div>

        <p className="mt-5 text-center text-[10px] text-[#77718D] sm:text-xs">
          Your Digital World, One Marketplace.
        </p>
      </div>
    </section>
  );
};

export default Register;
