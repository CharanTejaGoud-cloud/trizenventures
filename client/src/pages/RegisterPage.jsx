import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Lock, Mail, UserRound } from "lucide-react";
import { useState } from "react";
import AuthLayout from "../layouts/AuthLayout";
import TextField from "../components/TextField";
import Button from "../components/Button";
import Alert from "../components/Alert";
import { FullPageLoader } from "../components/Spinner";
import useAuth from "../hooks/useAuth";
import { registerFormSchema } from "../utils/validation";
import { homeForRole } from "../utils/constants";

export default function RegisterPage() {
  const { user, initializing, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  if (initializing) return <FullPageLoader />;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const onSubmit = async (formValues) => {
    setServerError("");
    const values = {
      fullName: formValues.fullName,
      email: formValues.email,
      password: formValues.password,
    };

    try {
      const created = await registerUser(values);
      navigate(homeForRole(created.role), { replace: true });
    } catch (error) {
      if (Array.isArray(error.errors)) {
        error.errors.forEach((item) => {
          if (["fullName", "email", "password"].includes(item.field)) {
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
      title="Create your provider account"
      subtitle="Start your onboarding. You can complete your profile step by step."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {serverError && <Alert variant="error">{serverError}</Alert>}

        <TextField
          label="Full name"
          icon={UserRound}
          autoComplete="name"
          placeholder="Your full name"
          error={errors.fullName?.message}
          {...register("fullName")}
        />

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
          autoComplete="new-password"
          placeholder="Create a password"
          hint="At least 8 characters with a letter and a number."
          error={errors.password?.message}
          {...register("password")}
        />

        <TextField
          label="Confirm password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={isSubmitting}
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
