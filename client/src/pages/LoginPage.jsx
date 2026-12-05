import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { useState } from "react";
import AuthLayout from "../layouts/AuthLayout";
import TextField from "../components/TextField";
import Button from "../components/Button";
import Alert from "../components/Alert";
import { FullPageLoader } from "../components/Spinner";
import useAuth from "../hooks/useAuth";
import { loginFormSchema } from "../utils/validation";
import { homeForRole } from "../utils/constants";

export default function LoginPage() {
  const { user, initializing, login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  if (initializing) return <FullPageLoader />;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const loggedIn = await login(values);
      navigate(homeForRole(loggedIn.role), { replace: true });
    } catch (error) {
      if (Array.isArray(error.errors)) {
        error.errors.forEach((item) => {
          if (item.field === "email" || item.field === "password") {
            setError(item.field, { type: "server", message: item.message });
          }
        });
        setServerError("Please fix the highlighted fields.");
      } else {
        setServerError(error.message);
      }
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue your provider onboarding or admin review."
      footer={
        <>
          New service provider?{" "}
          <Link
            to="/register"
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {serverError && <Alert variant="error">{serverError}</Alert>}

        <TextField
          label="Email address"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <TextField
          label="Password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password")}
        />

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={isSubmitting}
        >
          {isSubmitting ? "Logging in..." : "Log in"}
        </Button>
      </form>
    </AuthLayout>
  );
}
