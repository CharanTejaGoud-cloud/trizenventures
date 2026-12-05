import { ShieldCheck } from "lucide-react";

// Shared split-screen shell for login and registration.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(16,185,129,0.45), transparent 45%), radial-gradient(circle at 80% 70%, rgba(59,130,246,0.35), transparent 45%)",
          }}
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-400/40">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
            </span>
            <div>
              <p className="text-lg font-semibold tracking-tight">Trizen Ventures</p>
              <p className="text-xs text-slate-400">Service Provider Portal</p>
            </div>
          </div>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight">
            Build trust. Get verified. Start serving.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Complete your provider profile, upload your documents, and let our
            team review your application — all in one place.
          </p>
          <div className="mt-8 flex gap-6 text-sm text-slate-400">
            <span>Profile</span>
            <span>Documents</span>
            <span>Verification</span>
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} Trizen Ventures
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex min-h-screen items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100">
                <ShieldCheck className="h-5 w-5 text-emerald-700" />
              </span>
              <span className="font-semibold text-slate-900">Trizen Ventures</span>
            </div>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle && <p className="mt-2 text-sm text-slate-600">{subtitle}</p>}

          <div className="mt-8">{children}</div>

          {footer && <div className="mt-6 text-sm text-slate-600">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
