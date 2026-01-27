import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Save,
  RefreshCcw,
  Mail,
  Phone,
  MapPin,
  FileText,
  Image as ImageIcon,
  BadgeCheck,
  Trash2,
  Plus,
  AlertTriangle,
} from "lucide-react";
import "react-quill/dist/quill.snow.css";
import ReactQuill from "react-quill";
import { toast } from "react-toastify";

import {
  AdminSettings,
  AdminEmail,
  AdminPhone,
  AdminAddress,
  ContactType,
  AddressType,
  useAdminGetSettingsQuery,
  useAdminUpsertSettingsMutation,
  useAdminUploadLogoMutation,
} from "../../../services/adminSettingsApi";

const sectionBase = "rounded-2xl border border-slate-800 bg-slate-900/40 p-6";
const inputBase =
  "mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-50 placeholder:text-slate-500 outline-none transition-all duration-200 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400";

type TabKey = "branding" | "policies" | "contacts" | "addresses";

const contactTypeOptions: { value: ContactType; label: string }[] = [
  { value: "support", label: "Support" },
  { value: "sales", label: "Sales" },
  { value: "billing", label: "Billing" },
  { value: "legal", label: "Legal" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "general", label: "General" },
  { value: "other", label: "Other" },
];

const addressTypeOptions: { value: AddressType; label: string }[] = [
  { value: "registered", label: "Registered Office" },
  { value: "corporate", label: "Corporate Office" },
  { value: "billing", label: "Billing Address" },
  { value: "branch", label: "Branch" },
  { value: "warehouse", label: "Warehouse" },
  { value: "other", label: "Other" },
];

const quillModules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link"],
    ["clean"],
  ],
};

function safeSettings(s?: AdminSettings): AdminSettings {
  return {
    id: s?.id,
    title: s?.title ?? "",
    description: s?.description ?? "",
    logoUrl: s?.logoUrl ?? "",
    policies: {
      privacyPolicy: s?.policies?.privacyPolicy ?? "",
      refundPolicy: s?.policies?.refundPolicy ?? "",
      agreement: s?.policies?.agreement ?? "",
      termsAndConditions: s?.policies?.termsAndConditions ?? "",
    },
    emails: s?.emails ?? [],
    phones: s?.phones ?? [],
    addresses: s?.addresses ?? [],
    updatedAt: s?.updatedAt,
  };
}

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<TabKey>("branding");

  const { data, isLoading, isFetching, refetch } = useAdminGetSettingsQuery();
  const [upsert, { isLoading: saving }] = useAdminUpsertSettingsMutation();
  const [uploadLogo, { isLoading: uploadingLogo }] = useAdminUploadLogoMutation();

  const serverSettings = useMemo(() => safeSettings(data?.data), [data]);
  const [form, setForm] = useState<AdminSettings>(serverSettings);

  useEffect(() => setForm(serverSettings), [serverSettings]);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const loading = isLoading || isFetching;

  const set = (k: keyof AdminSettings, v: any) => setForm((p:any) => ({ ...p, [k]: v }));
  const setPolicy = (k: keyof NonNullable<AdminSettings["policies"]>, v: string) =>
    setForm((p:any) => ({ ...p, policies: { ...(p.policies || {}), [k]: v } }));

  const onSave = async () => {
    try {
      // minimal validations (you can harden later)
      if ((form.title || "").trim().length < 2) {
        toast.error("Title is required");
        setTab("branding");
        return;
      }

      await upsert({
        title: form.title?.trim(),
        description: form.description?.trim(),
        logoUrl: form.logoUrl,
        policies: form.policies,
        emails: sanitizeEmails(form.emails || []),
        phones: sanitizePhones(form.phones || []),
        addresses: sanitizeAddresses(form.addresses || []),
      }).unwrap();

      toast.success("Settings saved");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to save settings");
    }
  };

  const onReset = () => {
    setForm(serverSettings);
    toast.info("Reset to last saved");
  };

  const onPickLogo = () => logoInputRef.current?.click();

  const onLogoChange = async (file?: File | null) => {
    if (!file) return;

    // instant preview
    const previewUrl = URL.createObjectURL(file);
    set("logoUrl", previewUrl);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadLogo(fd).unwrap();
      set("logoUrl", res.url);
      toast.success("Logo uploaded");
    } catch (err: any) {
      toast.error(err?.data?.message || "Logo upload failed");
      // keep preview anyway
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pt-16 md:pt-24 px-4 md:px-6 pb-12">
      <div className="mx-auto w-full max-w-6xl space-y-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold">Admin Settings</h1>
            <p className="text-slate-400 text-sm mt-1">
              Manage branding, policies, contact channels, and addresses.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700"
            >
              <RefreshCcw size={16} />
              Refresh
            </button>

            <button
              disabled={saving}
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700 disabled:opacity-60"
            >
              <RefreshCcw size={16} />
              Reset
            </button>

            <button
              disabled={saving}
              onClick={onSave}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        {loading ? (
          <div className={sectionBase}>Loading settings…</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
            {/* LEFT NAV */}
            <div className="space-y-2">
              <SideTab active={tab === "branding"} onClick={() => setTab("branding")} icon={<Building2 size={16} />} label="Branding" />
              <SideTab active={tab === "policies"} onClick={() => setTab("policies")} icon={<FileText size={16} />} label="Policies" />
              <SideTab active={tab === "contacts"} onClick={() => setTab("contacts")} icon={<Mail size={16} />} label="Contacts" />
              <SideTab active={tab === "addresses"} onClick={() => setTab("addresses")} icon={<MapPin size={16} />} label="Addresses" />

              <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="text-amber-300 mt-0.5" />
                  <p>
                    Policies are stored as <b>HTML</b> from the editor. Ensure your site renders it safely.
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT CONTENT */}
            <div className="space-y-6">
              {tab === "branding" && (
                <section className={sectionBase}>
                  <HeaderRow title="Branding" subtitle="Title, description and logo." />

                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    <Field label="Title">
                      <input
                        className={inputBase}
                        value={form.title || ""}
                        onChange={(e) => set("title", e.target.value)}
                        placeholder="e.g. TradeBro"
                      />
                    </Field>

                    <Field label="Short Description">
                      <input
                        className={inputBase}
                        value={form.description || ""}
                        onChange={(e) => set("description", e.target.value)}
                        placeholder="e.g. Copy trading made simple."
                      />
                    </Field>
                  </div>

                  <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-xl border border-slate-700 bg-slate-950 flex items-center justify-center overflow-hidden">
                          {form.logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={form.logoUrl} alt="logo" className="h-full w-full object-cover" />
                          ) : (
                            <ImageIcon className="text-slate-400" size={18} />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Logo</p>
                          <p className="text-xs text-slate-400">Upload your organization logo.</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => onLogoChange(e.target.files?.[0] || null)}
                        />

                        <button
                          onClick={onPickLogo}
                          disabled={uploadingLogo}
                          className="rounded-full bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700 disabled:opacity-60"
                        >
                          {uploadingLogo ? "Uploading..." : "Upload Logo"}
                        </button>
                      </div>
                    </div>

                    <Field label="Logo URL (Optional override)">
                      <input
                        className={inputBase}
                        value={form.logoUrl || ""}
                        onChange={(e) => set("logoUrl", e.target.value)}
                        placeholder="https://..."
                      />
                    </Field>
                  </div>
                </section>
              )}

              {tab === "policies" && (
                <section className={sectionBase}>
                  <HeaderRow title="Policies" subtitle="Edit documents using rich editor." />

                  <PolicyEditor
                    title="Privacy Policy"
                    value={form.policies?.privacyPolicy || ""}
                    onChange={(v) => setPolicy("privacyPolicy", v)}
                  />

                  <PolicyEditor
                    title="Refund Policy"
                    value={form.policies?.refundPolicy || ""}
                    onChange={(v) => setPolicy("refundPolicy", v)}
                  />

                  <PolicyEditor
                    title="Agreement"
                    value={form.policies?.agreement || ""}
                    onChange={(v) => setPolicy("agreement", v)}
                  />

                  <PolicyEditor
                    title="Terms & Conditions"
                    value={form.policies?.termsAndConditions || ""}
                    onChange={(v) => setPolicy("termsAndConditions", v)}
                  />
                </section>
              )}

              {tab === "contacts" && (
                <section className={sectionBase}>
                  <HeaderRow
                    title="Contacts"
                    subtitle="Multiple emails & phone numbers with a type (use-case)."
                  />

                  <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    {/* Emails */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold flex items-center gap-2">
                          <Mail size={16} /> Emails
                        </p>
                        <button
                          onClick={() =>
                            set("emails", [
                              ...(form.emails || []),
                              { type: "support", email: "", isPrimary: (form.emails || []).length === 0 },
                            ])
                          }
                          className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700"
                        >
                          <Plus size={14} /> Add Email
                        </button>
                      </div>

                      <div className="mt-4 space-y-3">
                        {(form.emails || []).map((em:any, idx:any) => (
                          <EmailRow
                            key={idx}
                            value={em}
                            onChange={(next) => {
                              const list = [...(form.emails || [])];
                              list[idx] = next;
                              set("emails", list);
                            }}
                            onDelete={() => {
                              const list = [...(form.emails || [])];
                              list.splice(idx, 1);
                              set("emails", list);
                            }}
                            makePrimary={() => {
                              const list = (form.emails || []).map((e:any, i:any) => ({
                                ...e,
                                isPrimary: i === idx,
                              }));
                              set("emails", list);
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Phones */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold flex items-center gap-2">
                          <Phone size={16} /> Phone Numbers
                        </p>
                        <button
                          onClick={() =>
                            set("phones", [
                              ...(form.phones || []),
                              { type: "support", countryCode: "+91", number: "", isPrimary: (form.phones || []).length === 0 },
                            ])
                          }
                          className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700"
                        >
                          <Plus size={14} /> Add Phone
                        </button>
                      </div>

                      <div className="mt-4 space-y-3">
                        {(form.phones || []).map((ph:any, idx:any) => (
                          <PhoneRow
                            key={idx}
                            value={ph}
                            onChange={(next) => {
                              const list = [...(form.phones || [])];
                              list[idx] = next;
                              set("phones", list);
                            }}
                            onDelete={() => {
                              const list = [...(form.phones || [])];
                              list.splice(idx, 1);
                              set("phones", list);
                            }}
                            makePrimary={() => {
                              const list = (form.phones || []).map((p:any, i:any) => ({
                                ...p,
                                isPrimary: i === idx,
                              }));
                              set("phones", list);
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {tab === "addresses" && (
                <section className={sectionBase}>
                  <HeaderRow title="Addresses" subtitle="Store multiple addresses by type." />

                  <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold flex items-center gap-2">
                        <MapPin size={16} /> Address List
                      </p>
                      <button
                        onClick={() =>
                          set("addresses", [
                            ...(form.addresses || []),
                            {
                              type: "registered",
                              label: "",
                              line1: "",
                              line2: "",
                              city: "",
                              state: "",
                              pincode: "",
                              country: "India",
                              googleMapUrl: "",
                            },
                          ])
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1.5 text-xs hover:bg-slate-700"
                      >
                        <Plus size={14} /> Add Address
                      </button>
                    </div>

                    <div className="mt-4 space-y-4">
                      {(form.addresses || []).map((ad:any, idx:any) => (
                        <AddressCard
                          key={idx}
                          value={ad}
                          onChange={(next) => {
                            const list = [...(form.addresses || [])];
                            list[idx] = next;
                            set("addresses", list);
                          }}
                          onDelete={() => {
                            const list = [...(form.addresses || [])];
                            list.splice(idx, 1);
                            set("addresses", list);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------- UI helpers -------------------- */

function SideTab({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm border transition ${
        active
          ? "bg-emerald-500 text-slate-950 border-emerald-500"
          : "bg-slate-900/50 text-slate-300 border-slate-800 hover:border-slate-700"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function HeaderRow({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <label className="text-xs font-medium text-slate-300">{label}</label>
      {children}
    </div>
  );
}

/* -------------------- Editors -------------------- */

function PolicyEditor({
  title,
  value,
  onChange,
}: {
  title: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">{title}</p>
        <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs border bg-emerald-500/10 text-emerald-300 border-emerald-400/30">
          <BadgeCheck size={14} />
          Editor
        </span>
      </div>

      <div className="mt-4">
        <div className="rounded-xl overflow-hidden border border-slate-800">
          <ReactQuill theme="snow" value={value} onChange={onChange} modules={quillModules} />
        </div>

        <p className="text-xs text-slate-400 mt-2">
          Tip: Use headings + bullet points for readability.
        </p>
      </div>
    </div>
  );
}

/* -------------------- Rows -------------------- */

function EmailRow({
  value,
  onChange,
  onDelete,
  makePrimary,
}: {
  value: AdminEmail;
  onChange: (v: AdminEmail) => void;
  onDelete: () => void;
  makePrimary: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="grid gap-3 md:grid-cols-[180px_1fr_120px] items-end">
        <div>
          <label className="text-xs text-slate-400">Type</label>
          <select
            className={inputLike()}
            value={value.type}
            onChange={(e) => onChange({ ...value, type: e.target.value as any })}
          >
            {contactTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-slate-400">Email</label>
          <input
            className={inputLike()}
            value={value.email}
            onChange={(e) => onChange({ ...value, email: e.target.value })}
            placeholder="support@yourdomain.com"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={makePrimary}
            className={`rounded-full px-3 py-1.5 text-xs border ${
              value.isPrimary
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                : "bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500"
            }`}
          >
            {value.isPrimary ? "Primary" : "Make Primary"}
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="rounded-full bg-rose-500/15 text-rose-300 border border-rose-400/30 px-3 py-1.5 text-xs hover:bg-rose-500/20"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function PhoneRow({
  value,
  onChange,
  onDelete,
  makePrimary,
}: {
  value: AdminPhone;
  onChange: (v: AdminPhone) => void;
  onDelete: () => void;
  makePrimary: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="grid gap-3 md:grid-cols-[180px_110px_1fr_140px] items-end">
        <div>
          <label className="text-xs text-slate-400">Type</label>
          <select
            className={inputLike()}
            value={value.type}
            onChange={(e) => onChange({ ...value, type: e.target.value as any })}
          >
            {contactTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-slate-400">Code</label>
          <input
            className={inputLike()}
            value={value.countryCode || ""}
            onChange={(e) => onChange({ ...value, countryCode: e.target.value })}
            placeholder="+91"
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Number</label>
          <input
            className={inputLike()}
            value={value.number}
            onChange={(e) => onChange({ ...value, number: e.target.value })}
            placeholder="9876543210"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...value, isWhatsapp: !value.isWhatsapp })}
            className={`rounded-full px-3 py-1.5 text-xs border ${
              value.isWhatsapp
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                : "bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500"
            }`}
          >
            {value.isWhatsapp ? "WhatsApp" : "Mark WhatsApp"}
          </button>

          <button
            type="button"
            onClick={makePrimary}
            className={`rounded-full px-3 py-1.5 text-xs border ${
              value.isPrimary
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                : "bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500"
            }`}
          >
            {value.isPrimary ? "Primary" : "Primary"}
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="rounded-full bg-rose-500/15 text-rose-300 border border-rose-400/30 px-3 py-1.5 text-xs hover:bg-rose-500/20"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function AddressCard({
  value,
  onChange,
  onDelete,
}: {
  value: AdminAddress;
  onChange: (v: AdminAddress) => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <MapPin size={16} className="text-slate-300" />
          <p className="text-sm font-semibold">Address</p>
        </div>

        <button
          type="button"
          onClick={onDelete}
          className="rounded-full bg-rose-500/15 text-rose-300 border border-rose-400/30 px-3 py-1.5 text-xs hover:bg-rose-500/20"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-xs text-slate-400">Type</label>
          <select
            className={inputLike()}
            value={value.type}
            onChange={(e) => onChange({ ...value, type: e.target.value as any })}
          >
            {addressTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-slate-400">Label (Optional)</label>
          <input
            className={inputLike()}
            value={value.label || ""}
            onChange={(e) => onChange({ ...value, label: e.target.value })}
            placeholder="e.g. Main Office"
          />
        </div>

        <div className="md:col-span-2">
          <label className="text-xs text-slate-400">Line 1</label>
          <input
            className={inputLike()}
            value={value.line1}
            onChange={(e) => onChange({ ...value, line1: e.target.value })}
            placeholder="Building / Street"
          />
        </div>

        <div className="md:col-span-2">
          <label className="text-xs text-slate-400">Line 2 (Optional)</label>
          <input
            className={inputLike()}
            value={value.line2 || ""}
            onChange={(e) => onChange({ ...value, line2: e.target.value })}
            placeholder="Area / Landmark"
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">City</label>
          <input
            className={inputLike()}
            value={value.city}
            onChange={(e) => onChange({ ...value, city: e.target.value })}
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">State</label>
          <input
            className={inputLike()}
            value={value.state}
            onChange={(e) => onChange({ ...value, state: e.target.value })}
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Pincode</label>
          <input
            className={inputLike()}
            value={value.pincode}
            onChange={(e) => onChange({ ...value, pincode: e.target.value })}
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Country</label>
          <input
            className={inputLike()}
            value={value.country}
            onChange={(e) => onChange({ ...value, country: e.target.value })}
          />
        </div>

        <div className="md:col-span-2">
          <label className="text-xs text-slate-400">Google Map URL (Optional)</label>
          <input
            className={inputLike()}
            value={value.googleMapUrl || ""}
            onChange={(e) => onChange({ ...value, googleMapUrl: e.target.value })}
            placeholder="https://maps.google.com/..."
          />
        </div>
      </div>
    </div>
  );
}

function inputLike() {
  return "mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400";
}

/* -------------------- Sanitizers -------------------- */

function sanitizeEmails(list: AdminEmail[]) {
  return list
    .map((x) => ({
      ...x,
      email: (x.email || "").trim(),
      label: (x.label || "").trim() || undefined,
      type: x.type || "support",
    }))
    .filter((x) => x.email.length > 0);
}

function sanitizePhones(list: AdminPhone[]) {
  return list
    .map((x) => ({
      ...x,
      countryCode: (x.countryCode || "").trim() || "+91",
      number: (x.number || "").trim(),
      label: (x.label || "").trim() || undefined,
      type: x.type || "support",
    }))
    .filter((x) => x.number.length > 0);
}

function sanitizeAddresses(list: AdminAddress[]) {
  return list
    .map((x) => ({
      ...x,
      label: (x.label || "").trim() || undefined,
      line1: (x.line1 || "").trim(),
      line2: (x.line2 || "").trim() || undefined,
      city: (x.city || "").trim(),
      state: (x.state || "").trim(),
      pincode: (x.pincode || "").trim(),
      country: (x.country || "").trim() || "India",
      googleMapUrl: (x.googleMapUrl || "").trim() || undefined,
      type: x.type || "registered",
    }))
    .filter((x) => x.line1 && x.city && x.state && x.pincode);
}
