"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Globe, Instagram, Twitter, Youtube, Upload, Trash2, Loader2, AlertCircle, Building2 } from "lucide-react";
import { api, getAuthSession, getAuthToken, setAuthData } from "@/app/api";

export default function CreatorSettingsPage() {
  const [saved, setSaved] = useState(false);
  const [savedMessage, setSavedMessage] = useState("Brand profile updated successfully");
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState("");
  const [logoImgError, setLogoImgError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    avatarUrl: "",
    bio: "",
    website: "",
    instagram: "",
    youtube: "",
    twitter: "",
  });

  const syncLocalSession = (updates: { name?: string; avatarUrl?: string | null }) => {
    const token = getAuthToken();
    const current = getAuthSession();
    if (token && current) {
      setAuthData(token, {
        ...current,
        ...(updates.name !== undefined ? { name: updates.name } : {}),
        ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl } : {}),
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("reviral:session-updated"));
      }
    }
  };

  useEffect(() => {
    // 1. Fetch authenticated user data
    api<{
      id: string;
      name: string;
      username: string;
      email: string;
      avatarUrl?: string | null;
      creatorProfile?: {
        bio?: string;
        website?: string;
        socialLinks?: { instagram?: string; youtube?: string; twitter?: string };
      };
    }>("/auth/me")
      .then((data) => {
        if (data) {
          const links = data.creatorProfile?.socialLinks || {};
          setForm({
            name: data.name || "",
            username: data.username || "",
            email: data.email || "",
            avatarUrl: data.avatarUrl || "",
            bio: data.creatorProfile?.bio || "",
            website: data.creatorProfile?.website || "",
            instagram: links.instagram || "",
            youtube: links.youtube || "",
            twitter: links.twitter || "",
          });
          setLogoImgError(false);
          syncLocalSession({ name: data.name, avatarUrl: data.avatarUrl ?? null });
        }
      })
      .catch(() => {
        // Fallback to local session
        const s = getAuthSession();
        if (s) {
          setForm((prev) => ({
            ...prev,
            name: s.name || s.username || "Brand",
            username: s.username || "brand",
            email: s.email || "",
            avatarUrl: s.avatarUrl || "",
          }));
        }
      });
  }, []);

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WebP, or SVG).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Logo image size exceeds 5MB limit. Please choose a smaller file.");
      return;
    }

    setUploadingLogo(true);
    setError("");
    setSaved(false);

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
      });

      const uploadRes = await api<{ url: string; publicId?: string }>("/upload", {
        method: "POST",
        body: JSON.stringify({ file: base64Data, folder: "creatorflow" }),
      });

      if (!uploadRes?.url) {
        throw new Error("Did not receive logo URL from upload server");
      }

      await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ avatarUrl: uploadRes.url }),
      });

      setForm((prev) => ({ ...prev, avatarUrl: uploadRes.url }));
      setLogoImgError(false);
      syncLocalSession({ avatarUrl: uploadRes.url });
      setSavedMessage("Brand logo updated and saved");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to upload brand logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    setUploadingLogo(true);
    setError("");
    setSaved(false);

    try {
      await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ avatarUrl: null }),
      });

      setForm((prev) => ({ ...prev, avatarUrl: "" }));
      setLogoImgError(false);
      syncLocalSession({ avatarUrl: null });
      setSavedMessage("Brand logo removed");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to remove brand logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    setError("");

    const trimmedLogoUrl = form.avatarUrl.trim();

    try {
      // 1. Update basic user info + Brand Logo URL
      await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name.trim(),
          avatarUrl: trimmedLogoUrl || null,
        }),
      });

      // 2. Update brand/creator-specific profile
      await api("/auth/profile/creator", {
        method: "PATCH",
        body: JSON.stringify({
          bio: form.bio,
          website: form.website.trim(),
          socialLinks: {
            instagram: form.instagram,
            youtube: form.youtube,
            twitter: form.twitter,
          },
        }),
      });

      syncLocalSession({
        name: form.name.trim(),
        avatarUrl: trimmedLogoUrl || null,
      });

      setSavedMessage("Brand profile updated successfully");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save brand profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-[-0.05em] text-neutral-900">Brand Profile &amp; Logo</h1>
        <p className="text-sm text-neutral-500">
          Manage your brand logo, identity, media channels, and public profile shown on campaigns.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic Identity & Brand Logo */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-base font-black text-neutral-900">Brand &amp; Account Identity</h2>

          {/* Brand Logo Uploader */}
          <div className="rounded-2xl border border-navy/10 bg-surface p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-navy/15 bg-white shadow-xs flex items-center justify-center">
                {form.avatarUrl && !logoImgError ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={form.avatarUrl}
                    alt={form.name || "Brand logo"}
                    onError={() => setLogoImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-navy/60">
                    {form.name ? (
                      <span className="text-lg font-black text-navy">
                        {form.name.slice(0, 2).toUpperCase()}
                      </span>
                    ) : (
                      <Building2 size={26} />
                    )}
                  </div>
                )}
                {uploadingLogo && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                    <Loader2 size={20} className="animate-spin" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-neutral-700">
                    Brand Logo
                  </p>
                  <p className="text-xs text-neutral-500">
                    Shown on your campaigns, marketplace cards, and workspace. PNG, JPG, WebP or SVG (max 5MB).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingLogo}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-navy/90 transition disabled:opacity-60"
                  >
                    {uploadingLogo ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                    <span>{form.avatarUrl ? "Change Logo" : "Upload Logo"}</span>
                  </button>

                  {form.avatarUrl && (
                    <button
                      type="button"
                      disabled={uploadingLogo}
                      onClick={handleRemoveLogo}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition disabled:opacity-60"
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-navy/10">
              <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                Or paste Brand Logo URL
              </label>
              <input
                type="url"
                value={form.avatarUrl}
                onChange={(e) => {
                  setLogoImgError(false);
                  setForm({ ...form, avatarUrl: e.target.value });
                }}
                placeholder="https://yourbrand.com/logo.png"
                className="w-full rounded-xl border border-navy/10 bg-white px-3.5 py-2 text-xs font-medium text-neutral-800 outline-none focus:border-navy"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Display / Brand Name
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2.5 text-sm outline-none focus:border-navy font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Username
              </label>
              <input
                disabled
                value={form.username}
                className="w-full rounded-xl border border-navy/10 bg-neutral-100 px-4 py-2.5 text-sm text-neutral-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
              Email Address
            </label>
            <input
              disabled
              value={form.email}
              className="w-full rounded-xl border border-navy/10 bg-neutral-100 px-4 py-2.5 text-sm text-neutral-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
              Brand Bio / Niche Summary
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Tell editors about your brand style, target audience, and preferred visual aesthetics..."
              className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2.5 text-sm outline-none focus:border-navy"
            />
          </div>
        </div>

        {/* Channels & Social Links */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-neutral-900">Official Links &amp; Social Channels</h2>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
              Website / Portfolio
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-surface px-3 py-2.5 text-sm">
              <Globe size={16} className="text-navy" />
              <input
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://yourbrand.com"
                className="w-full bg-transparent outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Instagram
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-surface px-3 py-2 text-xs">
                <Instagram size={14} className="text-pink-600" />
                <input
                  value={form.instagram}
                  onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                  placeholder="@handle"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                YouTube
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-surface px-3 py-2 text-xs">
                <Youtube size={14} className="text-red-600" />
                <input
                  value={form.youtube}
                  onChange={(e) => setForm({ ...form, youtube: e.target.value })}
                  placeholder="channel link"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Twitter / X
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-surface px-3 py-2 text-xs">
                <Twitter size={14} className="text-blue-500" />
                <input
                  value={form.twitter}
                  onChange={(e) => setForm({ ...form, twitter: e.target.value })}
                  placeholder="@handle"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
              <Check size={14} /> {savedMessage}
            </span>
          ) : <span />}

          <button
            type="submit"
            disabled={loading || uploadingLogo}
            className="rounded-full bg-navy px-7 py-2.5 text-sm font-bold text-white shadow-navy hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
