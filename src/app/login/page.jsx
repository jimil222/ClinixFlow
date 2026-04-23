"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Hospital, Mail, Lock, ArrowRight } from "lucide-react";

export default function Login() {
  const router = useRouter();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
        // keep user on login page
      }
    };

    redirectIfAuthenticated();
  }, [router]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/clinic/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to login");
        return;
      }

      router.push(`/dashboard/${data.clinicCode}`);
    } catch (err) {
      setError(err?.message || "Failed to login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      {/* Background decorations */}
      <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-[#00D2FF]/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-48 h-48 rounded-full bg-[#3A7BD5]/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md glass-strong rounded-3xl shadow-2xl p-8 md:p-10 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF]" />
        
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3A7BD5] to-[#00D2FF] flex items-center justify-center text-white shadow-lg">
            <Hospital className="w-8 h-8" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-[#1a2332] mb-2">Welcome Back</h2>
        <p className="text-center text-slate-500 mb-8">
          Sign in to access your clinic dashboard
        </p>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm text-center border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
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

          <button
            type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#3A7BD5] to-[#00D2FF] hover:from-[#2f6bbf] hover:to-[#00B4D8] text-white font-semibold py-3.5 rounded-xl transition-all disabled:opacity-70 mt-6 shadow-md hover:shadow-lg"
          >
            {loading ? "Signing In..." : "Sign In"}
            {!loading && <ArrowRight className="w-5 h-5" />}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-sm text-slate-500">
            Don't have a clinic yet?{" "}
            <a href="/create-clinic" className="font-semibold text-[#00B4D8] hover:underline">
              Create one
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
