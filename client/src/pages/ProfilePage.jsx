import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BriefcaseBusiness, LockKeyhole, MapPin, Phone, Save } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import Alert from "../components/Alert";
import Button from "../components/Button";
import CategoryPicker from "../components/CategoryPicker";
import ProfilePhotoUploader from "../components/ProfilePhotoUploader";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import TagInput from "../components/TagInput";
import TextField from "../components/TextField";
import useAuth from "../hooks/useAuth";
import {
  getMyProfile,
  updateMyProfile,
} from "../services/provider.service";
import { APPLICATION_STATUS } from "../utils/constants";
import { applyServerErrors } from "../utils/formErrors";
import { providerNavItems } from "../utils/navigation";
import { profileFormSchema } from "../utils/validation";

const emptyProfile = {
  phone: "",
  serviceCategories: [],
  skills: [],
  experienceYears: 0,
  serviceLocation: {
    city: "",
    area: "",
    state: "",
    pincode: "",
  },
};

const toFormValues = (profile) => ({
  phone: profile?.phone || "",
  serviceCategories: profile?.serviceCategories || [],
  skills: profile?.skills || [],
  experienceYears: profile?.experienceYears ?? 0,
  serviceLocation: {
    city: profile?.serviceLocation?.city || "",
    area: profile?.serviceLocation?.area || "",
    state: profile?.serviceLocation?.state || "",
    pincode: profile?.serviceLocation?.pincode || "",
  },
});

export default function ProfilePage() {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [serverError, setServerError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileFormSchema),
    defaultValues: emptyProfile,
  });

  useEffect(() => {
    if (isDirty) {
      setSavedMessage("");
      setServerError("");
    }
  }, [isDirty]);

  const loadProfile = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await getMyProfile();
      setProfile(data);
      reset(toFormValues(data));
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // Runs once on mount; loadProfile is intentionally not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locked = profile ? !profile.canEdit : false;
  const status = profile?.applicationStatus || APPLICATION_STATUS.DRAFT;

  const onSubmit = async (values) => {
    setServerError("");
    setSavedMessage("");

    try {
      const updated = await updateMyProfile(values);
      setProfile(updated);
      reset(toFormValues(updated));
      await refreshProfile().catch(() => {});
      setSavedMessage(
        `Profile saved successfully. Your profile is now ${updated.completionPercent}% complete.`
      );
    } catch (error) {
      const applied = applyServerErrors(error.errors, setError);

      if (applied) {
        setServerError("Please fix the highlighted fields and try again.");
      } else {
        setServerError(error.message);
      }
    }
  };

  const handlePhotoUploaded = async (updated) => {
    setProfile(updated);
    setSavedMessage(
      `Profile photo updated. Your profile is now ${updated.completionPercent}% complete.`
    );
    await refreshProfile().catch(() => {});
  };

  return (
    <DashboardLayout
      title="My profile"
      subtitle="Add the details admins need to review your application."
      navItems={providerNavItems}
    >
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Spinner label="Loading your profile..." />
        </div>
      ) : loadError ? (
        <div className="space-y-4">
          <Alert variant="error">{loadError}</Alert>
          <Button variant="secondary" onClick={loadProfile}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Application status
                </p>
                <div className="mt-2">
                  <StatusBadge status={status} />
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-500">
                  Profile completion
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {profile.completionPercent}%
                </p>
              </div>
            </div>

            <div
              className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={profile.completionPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completion"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${profile.completionPercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Verification documents are required to reach 100%.{" "}
              <Link
                to="/documents"
                className="font-semibold text-emerald-700 hover:underline"
              >
                Manage documents
              </Link>
            </p>

            {locked && (
              <Alert
                variant={status === APPLICATION_STATUS.APPROVED ? "success" : "info"}
                className="mt-5"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  {status === APPLICATION_STATUS.APPROVED
                    ? "Approved profiles are locked."
                    : "Your application is under review."}
                </span>{" "}
                {status === APPLICATION_STATUS.APPROVED
                  ? "Contact support if your service details need to change."
                  : "Editing is disabled until an admin makes a decision."}
              </Alert>
            )}

            {profile.rejectionRemarks && status !== APPLICATION_STATUS.APPROVED && (
              <Alert variant="error" className="mt-5">
                <span className="font-semibold">Admin feedback: </span>
                {profile.rejectionRemarks}
              </Alert>
            )}
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <aside className="space-y-6 lg:col-span-1">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-sm font-semibold text-slate-900">
                  Profile photo
                </h2>
                <ProfilePhotoUploader
                  photo={profile.profilePhoto}
                  onUploaded={handlePhotoUploaded}
                  disabled={locked}
                />
              </section>

              <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Why these details?
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Admins use your categories, skills, and location to verify that
                  you can safely deliver the services customers request.
                </p>
              </section>
            </aside>

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-6 lg:col-span-2"
              noValidate
            >
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Contact details
                  </h2>
                </div>

                <div className="mt-4">
                  <TextField
                    label="Phone number"
                    type="tel"
                    icon={Phone}
                    autoComplete="tel"
                    placeholder="+919876543210"
                    hint="Include your country code. This number is shared only with admins."
                    error={errors.phone?.message}
                    disabled={locked}
                    {...register("phone")}
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <BriefcaseBusiness
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Services and experience
                  </h2>
                </div>

                <div className="mt-5 space-y-6">
                  <Controller
                    name="serviceCategories"
                    control={control}
                    render={({ field }) => (
                      <CategoryPicker
                        value={field.value}
                        onChange={field.onChange}
                        disabled={locked}
                        error={errors.serviceCategories?.message}
                      />
                    )}
                  />

                  <Controller
                    name="skills"
                    control={control}
                    render={({ field }) => (
                      <TagInput
                        value={field.value}
                        onChange={field.onChange}
                        disabled={locked}
                        error={errors.skills?.message}
                      />
                    )}
                  />

                  <TextField
                    label="Years of experience"
                    type="number"
                    min="0"
                    max="60"
                    step="1"
                    placeholder="0"
                    hint="Enter 0 if you are just starting out."
                    error={errors.experienceYears?.message}
                    disabled={locked}
                    {...register("experienceYears")}
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Service location
                  </h2>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="City"
                    placeholder="Mumbai"
                    error={errors.serviceLocation?.city?.message}
                    disabled={locked}
                    {...register("serviceLocation.city")}
                  />
                  <TextField
                    label="Area or locality"
                    placeholder="Andheri West"
                    error={errors.serviceLocation?.area?.message}
                    disabled={locked}
                    {...register("serviceLocation.area")}
                  />
                  <TextField
                    label="State"
                    placeholder="Maharashtra"
                    error={errors.serviceLocation?.state?.message}
                    disabled={locked}
                    {...register("serviceLocation.state")}
                  />
                  <TextField
                    label="Pincode"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="400053"
                    error={errors.serviceLocation?.pincode?.message}
                    disabled={locked}
                    {...register("serviceLocation.pincode")}
                  />
                </div>
              </section>

              {serverError && <Alert variant="error">{serverError}</Alert>}
              {savedMessage && <Alert variant="success">{savedMessage}</Alert>}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs text-slate-500">
                  Your data is validated on the server before it is saved.
                </p>
                <Button
                  type="submit"
                  loading={isSubmitting}
                  disabled={locked}
                >
                  {!isSubmitting && (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isSubmitting ? "Saving..." : "Save profile"}
                </Button>
              </div>
            </form>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
