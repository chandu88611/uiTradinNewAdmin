import React from "react";
import { useForm } from "react-hook-form";
import { FiMail, FiLock } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  isAdminUser,
  useLazyGetProfileQuery,
  useLoginMutation,
} from "../../services/userApi";

type SignInFormValues = {
  email: string;
  password: string;
  remember: boolean;
};

const SignInPage: React.FC = () => {
  const navigate = useNavigate();

  const [login, { isLoading: isLoginLoading }] = useLoginMutation();
  const [getProfile, { isFetching: isProfileLoading }] =
    useLazyGetProfileQuery();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    defaultValues: {
      email: "",
      password: "",
      remember: true,
    },
  });

  const loading = isSubmitting || isLoginLoading || isProfileLoading;

 const onSubmit = async (data: SignInFormValues) => {
  try {
    await login({
      email: data.email.trim(),
      password: data.password,
    }).unwrap();

    const profile = await getProfile().unwrap();

    if (!isAdminUser(profile)) {
      toast.error("Access denied. Only admin users can access admin panel.");
      return;
    }

    toast.success("Admin login successful");
    navigate("/admin/dashboard", { replace: true });
  } catch (err: any) {
    toast.error(
      err?.data?.message ||
        err?.message ||
        "Login failed. Please check your credentials."
    );
  }
};

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-50">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(129,140,248,0.25),_transparent_55%),radial-gradient(circle_at_bottom,_rgba(16,185,129,0.18),_transparent_55%)]" />

      <div className="relative mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-800/80 bg-slate-900/90 p-6 shadow-[0_20px_70px_rgba(15,23,42,0.9)] backdrop-blur-xl transition-all duration-500 hover:border-emerald-400/70 sm:p-8">
          <div className="mb-6 space-y-2">
            <span className="inline-flex items-center rounded-full bg-slate-800/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-indigo-300/90">
              Admin access
            </span>

            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              Sign in to{" "}
              <span className="bg-gradient-to-r from-indigo-400 to-emerald-300 bg-clip-text text-transparent">
                TradebroX Admin
              </span>
            </h2>

            <p className="text-sm text-slate-400">
              Only authorized admin users can access this console.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                Email address
              </label>

              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-500">
                  <FiMail />
                </span>

                <input
                  type="email"
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-10 py-2.5 text-sm text-slate-50 placeholder:text-slate-500 outline-none transition-all duration-200 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                  placeholder="admin@tradebro.io"
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /\S+@\S+\.\S+/,
                      message: "Enter a valid email",
                    },
                  })}
                />
              </div>

              {errors.email && (
                <p className="text-xs text-rose-400">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                Password
              </label>

              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-500">
                  <FiLock />
                </span>

                <input
                  type="password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-10 py-2.5 text-sm text-slate-50 placeholder:text-slate-500 outline-none transition-all duration-200 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                  placeholder="Enter password"
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 6,
                      message: "At least 6 characters",
                    },
                  })}
                />
              </div>

              {errors.password && (
                <p className="text-xs text-rose-400">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <label className="flex cursor-pointer select-none items-center gap-2">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-emerald-400 focus:ring-emerald-500"
                  {...register("remember")}
                />
                <span>Keep me signed in</span>
              </label>

              <Link
                to="/forgot-password"
                className="font-medium text-emerald-400 hover:text-emerald-300"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-emerald-400 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_30px_rgba(16,185,129,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Signing in..." : "Sign in as Admin"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SignInPage;