"use client";

import { useEffect, useState } from "react";
import { Check, Link as LinkIcon, Phone, IndianRupee, Trash2, Scissors, CircleDot, AlertCircle } from "lucide-react";
import { api, getAuthSession } from "@/app/api";

const SOFTWARE_PRESETS = ["VN", "CapCut", "Premiere Pro", "After Effects", "DaVinci Resolve", "Alight Motion", "InShot"];

export default function EditorProfilePage() {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [earnerType, setEarnerType] = useState<"EDITOR" | "UGC_CREATOR">("EDITOR");
  const [editingSoftware, setEditingSoftware] = useState<string[]>(["CapCut"]);
  const [newSoftware, setNewSoftware] = useState("");
  const [followerCount, setFollowerCount] = useState("");

  const [skills, setSkills] = useState<string[]>([
    "Fast Paced Reels",
    "Sound Design",
    "CapCut Pro",
    "Premiere Pro",
    "Color Grading",
  ]);
  const [newSkill, setNewSkill] = useState("");

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    phoneNumber: "",
    upiId: "",
    bio: "",
    portfolioLink: "",
    tiktok: "",
    instagram: "",
    youtube: "",
  });

  useEffect(() => {
    api<{
      id: string;
      name: string;
      username: string;
      email: string;
      phoneNumber?: string | null;
      editorProfile?: {
        earnerType?: "EDITOR" | "UGC_CREATOR";
        editingSoftware?: string[];
        followerTier?: string | null;
        followerCount?: number | null;
        bio?: string;
        upiId?: string | null;
        skills?: string[];
        portfolio?: { link?: string };
        socialLinks?: { tiktok?: string; instagram?: string; youtube?: string };
      };
    }>("/auth/me")
      .then((data) => {
        if (data) {
          const links = data.editorProfile?.socialLinks || {};
          const portfolio = data.editorProfile?.portfolio || {};
          if (data.editorProfile?.earnerType === "UGC_CREATOR") {
            setEarnerType("UGC_CREATOR");
          }
          if (data.editorProfile?.editingSoftware && data.editorProfile.editingSoftware.length > 0) {
            setEditingSoftware(data.editorProfile.editingSoftware);
          }
          if (typeof data.editorProfile?.followerCount === "number") {
            setFollowerCount(String(data.editorProfile.followerCount));
          }
          if (data.editorProfile?.skills && data.editorProfile.skills.length > 0) {
            setSkills(data.editorProfile.skills);
          }
          setForm({
            name: data.name || "",
            username: data.username || "",
            email: data.email || "",
            phoneNumber: data.phoneNumber || "",
            upiId: data.editorProfile?.upiId || "",
            bio: data.editorProfile?.bio || "",
            portfolioLink: portfolio.link || "",
            tiktok: links.tiktok || "",
            instagram: links.instagram || "",
            youtube: links.youtube || "",
          });
        }
      })
      .catch(() => {
        const s = getAuthSession();
        if (s) {
          setForm((prev) => ({
            ...prev,
            name: s.name || s.username || "Editor",
            username: s.username || "editor",
            email: s.email || "editor@creatorflow.app",
          }));
        }
      });
  }, []);

  const toggleSoftware = (tool: string) => {
    setEditingSoftware((prev) =>
      prev.includes(tool) ? prev.filter((item) => item !== tool) : [...prev, tool]
    );
  };

  const handleAddSoftware = () => {
    const clean = newSoftware.trim();
    if (!clean || editingSoftware.includes(clean)) return;
    setEditingSoftware([...editingSoftware, clean]);
    setNewSoftware("");
  };

  const handleAddSkill = () => {
    if (!newSkill.trim() || skills.includes(newSkill.trim())) return;
    setSkills([...skills, newSkill.trim()]);
    setNewSkill("");
  };

  const handleRemoveSkill = (skill: string) => {
    setSkills(skills.filter((s) => s !== skill));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    setError("");

    const parsedCount = followerCount.trim() ? Number(followerCount.trim()) : null;

    try {
      // 1. Update basic user info
      await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name: form.name, phoneNumber: form.phoneNumber }),
      });

      // 2. Update editor/creator-specific profile including UPI ID, software, and follower info
      await api("/auth/profile/editor", {
        method: "PATCH",
        body: JSON.stringify({
          bio: form.bio,
          upiId: form.upiId,
          phoneNumber: form.phoneNumber,
          earnerType,
          editingSoftware,
          followerCount: parsedCount !== null && !Number.isNaN(parsedCount) ? Math.max(0, Math.floor(parsedCount)) : null,
          skills,
          portfolio: { link: form.portfolioLink },
          socialLinks: {
            tiktok: form.tiktok,
            instagram: form.instagram,
            youtube: form.youtube,
          },
        }),
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-[-0.05em] text-neutral-900">
          {earnerType === "UGC_CREATOR" ? "Creator / Influencer Profile" : "Editor Profile"}
        </h1>
        <p className="text-sm text-neutral-500">
          Manage your creator track, editing tools or follower count, UPI payout details, and portfolio.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          <AlertCircle size={15} className="shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identity & Bio */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-neutral-900">Identity & Pitch</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Display Name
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

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900">
                Manual UPI Payout Details
              </h3>
              <p className="text-[11px] text-emerald-800/80 mt-0.5">
                Reviral sends verified campaign earnings manually to this UPI ID and uses your phone number if payout coordination is needed.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                  UPI ID *
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-white px-3 py-2.5 text-sm">
                  <IndianRupee size={15} className="text-emerald-600 shrink-0" />
                  <input
                    value={form.upiId}
                    onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                    placeholder="yourname@okaxis"
                    className="w-full bg-transparent outline-none font-semibold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                  Phone Number *
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-white px-3 py-2.5 text-sm">
                  <Phone size={15} className="text-navy shrink-0" />
                  <input
                    type="tel"
                    value={form.phoneNumber}
                    onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full bg-transparent outline-none font-semibold"
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
              Editor Bio / Pitch Statement
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="e.g. Retention-first vertical video specialist. Proficient in sound design, motion graphics, and high-impact pacing..."
              className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2.5 text-sm outline-none focus:border-navy"
            />
          </div>
        </div>

        {/* Creator Track: Editor vs Creator / Influencer */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-neutral-900">Your Earning Track</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setEarnerType("EDITOR")}
              className={`rounded-xl border p-4 text-left transition ${
                earnerType === "EDITOR"
                  ? "border-navy bg-navy-soft/60 ring-1 ring-navy"
                  : "border-navy/10 bg-surface hover:border-navy/30"
              }`}
            >
              <div className="flex items-center gap-2 font-black text-sm text-neutral-900">
                <Scissors size={15} className="text-navy" />
                <span>Editor (Clipping)</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Cut clips from long videos &amp; earn per view
              </p>
            </button>

            <button
              type="button"
              onClick={() => setEarnerType("UGC_CREATOR")}
              className={`rounded-xl border p-4 text-left transition ${
                earnerType === "UGC_CREATOR"
                  ? "border-navy bg-navy-soft/60 ring-1 ring-navy"
                  : "border-navy/10 bg-surface hover:border-navy/30"
              }`}
            >
              <div className="flex items-center gap-2 font-black text-sm text-neutral-900">
                <CircleDot size={15} className="text-navy" />
                <span>Creator / Influencer (UGC)</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                UGC &amp; influencers: make reels about brands
              </p>
            </button>
          </div>

          {earnerType === "EDITOR" ? (
            <div className="space-y-3 pt-2 border-t border-navy/10">
              <label className="block text-xs font-bold uppercase text-neutral-600">
                Editing Software / Apps Used (VN, CapCut, etc.)
              </label>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...SOFTWARE_PRESETS, ...editingSoftware])).map((tool) => {
                  const active = editingSoftware.includes(tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => toggleSoftware(tool)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition border ${
                        active
                          ? "bg-navy text-white border-navy"
                          : "bg-surface text-neutral-600 border-navy/10 hover:border-navy/30"
                      }`}
                    >
                      {tool}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Add another editing app (e.g. Final Cut Pro)"
                  value={newSoftware}
                  onChange={(e) => setNewSoftware(e.target.value)}
                  className="flex-1 rounded-xl border border-navy/10 bg-surface px-4 py-2 text-xs outline-none focus:border-navy"
                />
                <button
                  type="button"
                  onClick={handleAddSoftware}
                  className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy/90 transition"
                >
                  Add App
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-navy/10">
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                  Followers Count *
                </label>
                <input
                  type="number"
                  min={0}
                  value={followerCount}
                  onChange={(e) => setFollowerCount(e.target.value)}
                  placeholder="e.g. 850 or 12500"
                  className="w-full rounded-xl border border-navy/10 bg-surface px-4 py-2 text-xs outline-none focus:border-navy"
                />
                <p className="text-[11px] text-neutral-400 mt-1">
                  Make sure your Instagram / YouTube / TikTok handle is added in the Portfolio &amp; Social section below.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Skills & Software */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-neutral-900">Editing Specialties & Software</h2>

          <div className="flex flex-wrap gap-2 mb-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 rounded-full bg-navy-soft px-3 py-1.5 text-xs font-bold text-navy"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:text-red-600 transition"
                >
                  <Trash2 size={13} />
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              placeholder="Add skill or tool (e.g. DaVinci Resolve, 3D Typography)"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              className="flex-1 rounded-xl border border-navy/10 bg-surface px-4 py-2 text-xs outline-none focus:border-navy"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy/90 transition"
            >
              Add Skill
            </button>
          </div>
        </div>

        {/* Portfolio & Sample Works */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-neutral-900">Portfolio & Sample Showreel</h2>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
              Portfolio Link (Google Drive / Notion / Website)
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-surface px-3 py-2.5 text-sm">
              <LinkIcon size={16} className="text-navy" />
              <input
                value={form.portfolioLink}
                onChange={(e) => setForm({ ...form, portfolioLink: e.target.value })}
                placeholder="https://drive.google.com/... or portfolio URL"
                className="w-full bg-transparent outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                TikTok Handle
              </label>
              <input
                value={form.tiktok}
                onChange={(e) => setForm({ ...form, tiktok: e.target.value })}
                placeholder="@handle"
                className="w-full rounded-xl border border-navy/10 bg-surface px-3 py-2 text-xs outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                Instagram
              </label>
              <input
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="@handle"
                className="w-full rounded-xl border border-navy/10 bg-surface px-3 py-2 text-xs outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                YouTube Channel
              </label>
              <input
                value={form.youtube}
                onChange={(e) => setForm({ ...form, youtube: e.target.value })}
                placeholder="channel link"
                className="w-full rounded-xl border border-navy/10 bg-surface px-3 py-2 text-xs outline-none"
              />
            </div>
          </div>
        </div>

        {/* Save */}
        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
              <Check size={14} /> Editor profile updated successfully
            </span>
          ) : <span />}

          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-navy px-7 py-2.5 text-sm font-bold text-white hover:bg-navy/90 active:scale-[0.99] transition disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
