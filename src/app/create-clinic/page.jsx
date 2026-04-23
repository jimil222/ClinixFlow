"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Hospital, User, MapPin, Mail, Lock, ArrowRight, Sparkles } from "lucide-react";

export default function CreateClinic() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    doctorName: "",
    address: "",
    email: "",
    password: ""
  });
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const redirectIfAuthenticated = async () => {
      try {
        const res = await fetch("/api/clinic/me");
        if (!res.ok) return;
        const data = await res.json();
        if (data?.clinic?.clinicCode) {
          router.replace(`/dashboard/${data.clinic.clinicCode}`);
        }
      } catch {
        // keep user on create page
      }
    };

    redirectIfAuthenticated();
  }, [router]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const createClinic = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError("");

    try {
      const res = await fetch("/api/clinic/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to create clinic");
        return;
      }

      router.push(`/dashboard/${data.clinicCode}`);
    } catch (err) {
      setError(err?.message || "Failed to create clinic");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left side: Gradient branding with glassmorphism overlay */}
      <div className="w-full md:w-5/12 bg-gradient-to-br from-[#3A7BD5] to-[#00D2FF] p-10 md:p-14 text-white flex flex-col justify-between relative overflow-hidden min-h-[280px] md:min-h-screen">
        {/* Floating glass decorations */}
        <div className="absolute top-20 right-10 w-32 h-32 rounded-full bg-white/10 backdrop-blur-sm" />
        <div className="absolute bottom-32 left-10 w-48 h-48 rounded-full bg-white/10 backdrop-blur-sm" />
        <div className="absolute top-1/2 right-1/4 w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-sm rotate-12" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 font-bold text-2xl tracking-tight mb-16">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Hospital className="w-6 h-6" />
            </div>
            ClinixFlow
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold leading-tight">
            Manage your clinic flow effortlessly.
          </h2>
          <p className="mt-6 text-white/80 text-lg leading-relaxed max-w-sm">
            Join 2,000+ medical professionals optimizing patient wait times and streamlining operational excellence.
          </p>
        </div>
        <div className="hidden md:block relative z-10">
          <p className="text-sm text-white/60">© 2026 ClinixFlow Technologies</p>
        </div>
      </div>

      {/* Right side: Form */}
      <div className="w-full md:w-7/12 flex items-center justify-center p-6 md:p-10 lg:p-14">
        <div className="w-full max-w-3xl glass-strong rounded-3xl shadow-xl p-6 md:p-8 relative overflow-hidden">
          {/* Top gradient accent */}
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF]" />

          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-[#00B4D8]" />
            <h2 className="text-2xl font-bold text-[#1a2332]">Create Your Clinic</h2>
          </div>
          <p className="text-slate-500 mb-6">
            Enter details to set up your digital workspace.
          </p>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={createClinic} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Clinic Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Hospital className="w-5 h-5" />
                </div>
                <input
                  required name="name" value={formData.name} onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00D1FF] focus:border-[#00D1FF] outline-none transition-all text-[#1a2332] placeholder:text-slate-400"
                  placeholder="e.g. Sunrise Medical Center"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Doctor's Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-5 h-5" />
                </div>
                <input
                  required name="doctorName" value={formData.doctorName} onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00D1FF] focus:border-[#00D1FF] outline-none transition-all text-[#1a2332] placeholder:text-slate-400"
                  placeholder="e.g. Dr. Jane Doe"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  required type="email" name="email" value={formData.email} onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00D1FF] focus:border-[#00D1FF] outline-none transition-all text-[#1a2332] placeholder:text-slate-400"
                  placeholder="doctor@clinic.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  required type="password" name="password" value={formData.password} onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00D1FF] focus:border-[#00D1FF] outline-none transition-all text-[#1a2332] placeholder:text-slate-400"
                  placeholder="••••••••"
                />
              </div>
            </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Clinic Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <MapPin className="w-5 h-5" />
                </div>
                <input
                  required name="address" value={formData.address} onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00D1FF] focus:border-[#00D1FF] outline-none transition-all text-[#1a2332] placeholder:text-slate-400"
                  placeholder="123 Health Ave, City"
                />
              </div>
            </div>

            <button
              type="submit" disabled={creating}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] hover:from-[#2f6bbf] hover:to-[#00B4D8] text-white font-semibold py-3 rounded-xl transition-all disabled:opacity-70 mt-1 shadow-md hover:shadow-lg"
            >
              {creating ? "Creating Account..." : "Register Clinic"}
              {!creating && <ArrowRight className="w-5 h-5" />}
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Already have an account?{" "}
              <a href="/login" className="font-semibold text-[#00B4D8] hover:underline">
                Sign In
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}