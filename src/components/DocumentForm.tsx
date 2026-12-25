import React, { useRef, useState } from "react";
import { CompanyInfo, SampleMessageItem, CustomField, getDefaultSampleMessagesList } from "../types/document";
import { extractCompanyInfoOffline, isOrgDomain } from "../utils/imageExtractor";
import { 
  Building2, 
  Globe, 
  MapPin, 
  Phone, 
  Mail, 
  Calendar, 
  Link2, 
  Sparkles, 
  RotateCcw,
  MessageSquareText,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Plus,
  Trash2,
  SlidersHorizontal,
  Edit3,
  Check,
  ImagePlus,
  Loader2,
  AlertCircle,
  Tag
} from "lucide-react";

interface DocumentFormProps {
  formData: CompanyInfo;
  onChange: (data: CompanyInfo) => void;
  highlightFields: boolean;
  setHighlightFields: (v: boolean) => void;
  onOrgDomainDetected?: (website: string) => void;
}

export const DocumentForm: React.FC<DocumentFormProps> = ({
  formData,
  onChange,
  highlightFields,
  setHighlightFields,
  onOrgDomainDetected,
}) => {
  // Collapsed by default as requested: user clicks button to edit
  const [showSampleMessages, setShowSampleMessages] = useState<boolean>(false);
  const [showCustomFields, setShowCustomFields] = useState<boolean>(true);

  // Offline OCR Screenshot Auto-Fill (no API tokens needed)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isScanningOcr, setIsScanningOcr] = useState<boolean>(false);
  const [ocrStatus, setOcrStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const processScreenshotOffline = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setOcrStatus({ type: "error", text: "Please upload an image file (PNG, JPG, WebP)." });
      return;
    }

    setIsScanningOcr(true);
    setOcrStatus(null);

    try {
      const result = await extractCompanyInfoOffline(file);
      const d = result.data;

      if (result.filledCount === 0) {
        setOcrStatus({
          type: "error",
          text: "No readable fields found. Try a clearer screenshot.",
        });
        return;
      }

      const nextLegal = d.legalCompany?.trim() || formData.legalCompany;
      const nextDba = d.dba?.trim() || formData.dba;
      const nextSite = d.website?.trim() || formData.website;
      const nextAddress = d.businessAddress?.trim() || formData.businessAddress;
      const nextPhone = d.phoneNumber?.trim() || formData.phoneNumber;
      const nextEmail = d.email?.trim() || formData.email;
      const cleanSite = nextSite.replace(/\/+$/, "");

      onChange({
        ...formData,
        legalCompany: nextLegal,
        dba: nextDba,
        website: nextSite,
        businessAddress: nextAddress,
        phoneNumber: nextPhone,
        email: nextEmail,
        privacyPolicyUrl:
          !formData.privacyPolicyUrl && cleanSite
            ? `${cleanSite}/privacy-policy`
            : formData.privacyPolicyUrl,
        termsUrl:
          !formData.termsUrl && cleanSite
            ? `${cleanSite}/terms-and-conditions`
            : formData.termsUrl,
        sampleMessages:
          formData.sampleMessages.length > 0
            ? formData.sampleMessages
            : getDefaultSampleMessagesList(nextDba || nextLegal, nextSite, nextPhone),
      });

      setOcrStatus({
        type: "success",
        text: `Auto-filled ${result.filledCount} field${result.filledCount > 1 ? "s" : ""} (Offline OCR — No API used).`,
      });

      if (d.website && isOrgDomain(d.website)) {
        onOrgDomainDetected?.(d.website.trim());
      }
    } catch (err: any) {
      setOcrStatus({
        type: "error",
        text: err?.message || "Failed to scan screenshot offline.",
      });
    } finally {
      setIsScanningOcr(false);
    }
  };

  const handleOcrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processScreenshotOffline(file);
    e.target.value = "";
  };

  const handleOcrDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processScreenshotOffline(file);
  };

  const handleOcrPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          e.stopPropagation();
          processScreenshotOffline(file);
          return;
        }
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    onChange({
      ...formData,
      [name]: value,
    });
  };

  // Sync Website URL in Sample Messages whenever Website URL is changed
  const handleWebsiteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    const oldUrl = formData.website;

    const updatedSamples = formData.sampleMessages.map((item) => {
      let msg = item.message;
      if (oldUrl && oldUrl.trim() && msg.includes(oldUrl.trim())) {
        msg = msg.replaceAll(oldUrl.trim(), newUrl);
      } else {
        msg = msg.replace(/https?:\/\/[^\s]+(?=[.,]?(\s|$))/gi, newUrl);
      }
      return {
        ...item,
        message: msg,
      };
    });

    onChange({
      ...formData,
      website: newUrl,
      sampleMessages: updatedSamples,
    });
  };

  // Sync DBA / Brand Name in Sample Messages whenever DBA is changed
  const handleDbaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newBrand = e.target.value;
    const oldBrand = formData.dba.trim();

    const updatedSamples = formData.sampleMessages.map((item) => {
      let msg = item.message;
      if (oldBrand && newBrand) {
        msg = msg.replaceAll(oldBrand, newBrand);
      }
      return {
        ...item,
        message: msg,
      };
    });

    onChange({
      ...formData,
      dba: newBrand,
      sampleMessages: updatedSamples,
    });
  };

  // Strictly enforce only numbers & optional leading + for phone number and sync into Sample Messages
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const hasPlus = raw.startsWith("+");
    const digits = raw.replace(/\D/g, "");
    const clean = (hasPlus ? "+" : "") + digits;
    const oldPhone = formData.phoneNumber.trim();

    const updatedSamples = formData.sampleMessages.map((item) => {
      if (oldPhone && clean && item.message.includes(oldPhone)) {
        return { ...item, message: item.message.replaceAll(oldPhone, clean) };
      }
      return item;
    });

    onChange({
      ...formData,
      phoneNumber: clean,
      sampleMessages: updatedSamples,
    });
  };

  // --- Sample Messages Management ---
  const handleUpdateSampleMessage = (id: string, field: "title" | "message", val: string) => {
    const updated = formData.sampleMessages.map((item) => {
      if (item.id === id) {
        return { ...item, [field]: val };
      }
      return item;
    });
    onChange({ ...formData, sampleMessages: updated });
  };

  const handleAddSampleMessage = () => {
    const newId = "sample-" + Date.now();
    const brand = formData.dba.trim() || formData.legalCompany || "Company";
    const newItem: SampleMessageItem = {
      id: newId,
      title: "Appointment Reminder",
      message: `${brand}: Hi, this is a reminder for your upcoming appointment. Reply STOP to opt out or HELP for assistance.`,
    };
    onChange({
      ...formData,
      sampleMessages: [...formData.sampleMessages, newItem],
    });
  };

  const handleDeleteSampleMessage = (id: string) => {
    const updated = formData.sampleMessages.filter((item) => item.id !== id);
    onChange({ ...formData, sampleMessages: updated });
  };

  const handleRegenerateSamples = () => {
    const brand = formData.dba.trim() || formData.legalCompany;
    const samples = getDefaultSampleMessagesList(brand, formData.website, formData.phoneNumber);
    onChange({
      ...formData,
      sampleMessages: samples,
    });
  };

  // --- Custom Fields Management ---
  const handleAddCustomField = () => {
    const newId = "custom-" + Date.now();
    const newField: CustomField = {
      id: newId,
      label: "Support Hours",
      value: "Monday – Friday, 8:00 AM – 5:00 PM",
    };
    onChange({
      ...formData,
      customFields: [...formData.customFields, newField],
    });
  };

  const handleUpdateCustomField = (id: string, field: "label" | "value", val: string) => {
    const updated = formData.customFields.map((f) => {
      if (f.id === id) {
        return { ...f, [field]: val };
      }
      return f;
    });
    onChange({ ...formData, customFields: updated });
  };

  const handleDeleteCustomField = (id: string) => {
    const updated = formData.customFields.filter((f) => f.id !== id);
    onChange({ ...formData, customFields: updated });
  };

  // --- Test Data Presets ---
  const loadPreset = (preset: "healthcare" | "staffing") => {
    if (preset === "healthcare") {
      const brand = "Example Brand";
      const site = "https://www.example.com";
      onChange({
        legalCompany: "Example Company LLC",
        dba: brand,
        website: site,
        businessAddress: "123 Main Street, Suite 100, Austin, TX 78701",
        phoneNumber: "+15551234567",
        email: "support@example.com",
        effectiveDate: "July 2026",
        privacyPolicyUrl: "https://www.example.com/privacy-policy",
        termsUrl: "https://www.example.com/terms-and-conditions",
        sampleMessages: getDefaultSampleMessagesList(brand, site),
        customFields: [],
      });
    } else {
      const brand = "Example Staffing";
      const site = "https://www.example-staffing.com";
      onChange({
        legalCompany: "Example Staffing LLC",
        dba: brand,
        website: site,
        businessAddress: "450 Market Street, Suite 200, Chicago, IL 60601",
        phoneNumber: "+15559876543",
        email: "contact@example-staffing.com",
        effectiveDate: "July 2026",
        privacyPolicyUrl: "https://www.example-staffing.com/privacy-policy",
        termsUrl: "https://www.example-staffing.com/terms-and-conditions",
        sampleMessages: getDefaultSampleMessagesList(brand, site),
        customFields: [],
      });
    }
  };

  const handleReset = () => {
    onChange({
      legalCompany: "",
      dba: "",
      website: "",
      businessAddress: "",
      phoneNumber: "",
      email: "",
      effectiveDate: "July 2026",
      privacyPolicyUrl: "",
      termsUrl: "",
      businessIndustry: "",
      selectedUseCases: [],
      useCaseDescription: "",
      optInWorkflow: "",
      optInForm: undefined,
      sampleMessages: [],
      customFields: [],
    });
  };

  return (
    <div className="bg-white/70 backdrop-blur-xs rounded-2xl shadow-xs border border-white/80 p-4 space-y-4">
      {/* Header & Presets */}
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <img
                src="/company-details-logo.png"
                alt="Company Details"
                className="w-6 h-6 object-contain flex-shrink-0"
              />
              Company & Contact Details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Input info to populate all 3 compliance documents
            </p>
          </div>
          <button
            onClick={handleReset}
            title="Clear all fields"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors text-xs flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Quick Test Presets */}
        <div className="flex flex-wrap gap-2 pt-3">
          <button
            onClick={() => loadPreset("healthcare")}
            className="px-2.5 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg border border-indigo-200/60 flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            Test Data: Healthcare
          </button>
          <button
            onClick={() => loadPreset("staffing")}
            className="px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg border border-slate-200 flex items-center gap-1.5 transition-colors"
          >
            Test Data: Staffing
          </button>
        </div>

        {/* Offline Screenshot Auto-Fill Dropzone (Free fallback when AI API tokens run out) */}
        <div
          tabIndex={0}
          onClick={() => !isScanningOcr && fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleOcrDrop}
          onPaste={handleOcrPaste}
          className={`mt-3 rounded-xl border border-dashed px-3 py-2.5 flex items-center gap-3 cursor-pointer transition select-none focus:outline-none focus:ring-2 focus:ring-amber-400/50 ${
            isDragging
              ? "border-amber-500 bg-amber-50/90"
              : "border-slate-300 bg-slate-50/70 hover:bg-slate-100/80 hover:border-amber-400"
          } ${isScanningOcr ? "opacity-75 pointer-events-none" : ""}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleOcrFileChange}
            className="hidden"
          />
          <div className="w-9 h-9 rounded-lg bg-[#F8CE46] flex items-center justify-center flex-shrink-0 shadow-xs">
            {isScanningOcr ? (
              <Loader2 className="w-4 h-4 text-slate-900 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4 text-slate-900" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>{isScanningOcr ? "Scanning offline..." : "Auto-Fill from Screenshot"}</span>
              <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide rounded bg-emerald-100 text-emerald-700">
                Free OCR
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
              Upload, drop, or paste (Cmd+V)
            </div>
          </div>
        </div>

        {ocrStatus && (
          <div
            className={`mt-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium flex items-start gap-1.5 ${
              ocrStatus.type === "success"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                : "bg-rose-50 text-rose-700 border border-rose-200/80"
            }`}
          >
            {ocrStatus.type === "success" ? (
              <Check className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            )}
            <span className="break-words">{ocrStatus.text}</span>
          </div>
        )}
      </div>

      {/* Main Standard Fields */}
      <div className="space-y-4">
        {/* Group 1: Business Identity */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Business Identity
            </span>
            <div className="flex-1 h-px bg-slate-200/80" />
          </div>

          {/* Legal Company */}
          <div>
            <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
              Legal Company Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative group">
              <Building2 className="w-4 h-4 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
              <input
                type="text"
                name="legalCompany"
                value={formData.legalCompany}
                onChange={handleChange}
                placeholder="e.g. Example Company LLC"
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400 font-medium text-slate-900 placeholder:text-slate-400 transition"
                required
              />
            </div>
          </div>

          {/* DBA / Brand Name */}
          <div>
            <label className="flex items-center justify-between text-[11.5px] font-semibold text-slate-700 mb-1">
              <span>DBA / Brand Name</span>
              <span className="text-[10px] text-slate-400 font-normal">Used in SMS &amp; headers</span>
            </label>
            <div className="relative group">
              <Tag className="w-4 h-4 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
              <input
                type="text"
                name="dba"
                value={formData.dba}
                onChange={handleDbaChange}
                placeholder="Defaults to Legal Company if blank"
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400 font-medium text-slate-900 placeholder:text-slate-400 transition"
              />
            </div>
          </div>

          {/* Website URL (Auto-syncs in sample messages) */}
          <div>
            <label className="flex items-center justify-between text-[11.5px] font-semibold text-slate-700 mb-1">
              <span>Website URL <span className="text-rose-500">*</span></span>
              <span className="text-[10px] text-emerald-600 font-medium">Auto-syncs SMS</span>
            </label>
            <div className="relative group">
              <Globe className="w-4 h-4 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
              <input
                type="url"
                name="website"
                value={formData.website}
                onChange={handleWebsiteChange}
                placeholder="https://www.example.com"
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400 font-medium text-slate-900 placeholder:text-slate-400 transition"
                required
              />
            </div>
          </div>
        </div>

        {/* Group 2: Contact & Location */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Contact &amp; Location
            </span>
            <div className="flex-1 h-px bg-slate-200/80" />
          </div>

          {/* Business Address */}
          <div>
            <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
              Business Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative group">
              <MapPin className="w-4 h-4 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
              <input
                type="text"
                name="businessAddress"
                value={formData.businessAddress}
                onChange={handleChange}
                placeholder="Street, City, State ZIP"
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400 font-medium text-slate-900 placeholder:text-slate-400 transition"
                required
              />
            </div>
          </div>

          {/* Phone Number (full width — no cramped wrapping) */}
          <div>
            <label className="flex items-center justify-between text-[11.5px] font-semibold text-slate-700 mb-1">
              <span>Phone Number <span className="text-rose-500">*</span></span>
              <span className="text-[10px] text-slate-400 font-normal">Numbers only</span>
            </label>
            <div className="relative group">
              <Phone className="w-4 h-4 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
              <input
                type="text"
                name="phoneNumber"
                inputMode="tel"
                value={formData.phoneNumber}
                onChange={handlePhoneChange}
                placeholder="+15551234567"
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400 font-medium text-slate-900 placeholder:text-slate-400 transition"
                required
              />
            </div>
          </div>

          {/* Contact Email (full width — long emails stay fully readable) */}
          <div>
            <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
              Contact Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative group">
              <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="support@example.com"
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400 font-medium text-slate-900 placeholder:text-slate-400 transition"
                required
              />
            </div>
          </div>

          {/* Effective Date */}
          <div>
            <label className="flex items-center justify-between text-[11.5px] font-semibold text-slate-700 mb-1">
              <span>Effective Date</span>
              <span className="text-[10px] text-slate-400 font-normal">Shown on top of docs</span>
            </label>
            <div className="relative group">
              <Calendar className="w-4 h-4 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
              <input
                type="text"
                name="effectiveDate"
                value={formData.effectiveDate}
                onChange={handleChange}
                placeholder="e.g. July 2026"
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400 font-medium text-slate-900 placeholder:text-slate-400 transition"
              />
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* DYNAMIC CUSTOM FIELDS (ADD / DELETE OPTIONAL FIELDS)     */}
        {/* ======================================================== */}
        <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowCustomFields(!showCustomFields)}
              className="min-w-0 text-xs font-extrabold text-slate-900 flex items-center gap-1.5 hover:text-amber-700 transition"
            >
              <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">Custom Fields</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-[#F8CE46] tabular-nums flex-shrink-0">
                {formData.customFields.length}
              </span>
              {showCustomFields ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              )}
            </button>
            <button
              type="button"
              onClick={handleAddCustomField}
              className="whitespace-nowrap flex-shrink-0 text-[11px] font-bold text-slate-900 bg-white hover:bg-[#F8CE46]/25 px-2.5 py-1 rounded-full border border-slate-200 hover:border-amber-400 shadow-2xs flex items-center gap-1 transition active:scale-95"
            >
              <Plus className="w-3 h-3" />
              Add Field
            </button>
          </div>

          {showCustomFields && (
            <div className="space-y-2">
              {formData.customFields.length === 0 ? (
                <div className="text-[11px] text-slate-500 bg-slate-50/80 px-3 py-2.5 rounded-xl border border-dashed border-slate-300/80 leading-relaxed">
                  Add extra attributes like <span className="font-semibold text-slate-700">Support Hours</span>, <span className="font-semibold text-slate-700">Fax</span>, or <span className="font-semibold text-slate-700">License #</span>.
                </div>
              ) : (
                formData.customFields.map((field) => (
                  <div key={field.id} className="flex items-center gap-1.5 bg-white/90 p-2 rounded-xl border border-slate-200/90 shadow-2xs">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => handleUpdateCustomField(field.id, "label", e.target.value)}
                      placeholder="Label"
                      className="w-1/3 px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400"
                    />
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) => handleUpdateCustomField(field.id, "value", e.target.value)}
                      placeholder="Value"
                      className="flex-1 px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8CE46]/35 focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomField(field.id)}
                      title="Delete this field"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition flex-shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* DYNAMIC SAMPLE MESSAGES (BUTTON TO OPEN/EDIT)            */}
        {/* ======================================================== */}
        <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5">
              <span className="w-6 h-6 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0">
                <MessageSquareText className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-extrabold text-slate-900 truncate">
                Sample Messages
              </span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 text-white tabular-nums flex-shrink-0">
                {formData.sampleMessages.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowSampleMessages(!showSampleMessages)}
              className={`whitespace-nowrap flex-shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 transition active:scale-95 ${
                showSampleMessages
                  ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                  : "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
              }`}
            >
              {showSampleMessages ? (
                <>
                  <Check className="w-3 h-3" />
                  Done
                </>
              ) : (
                <>
                  <Edit3 className="w-3 h-3" />
                  Edit
                </>
              )}
            </button>
          </div>

          {/* Collapsed Compact State */}
          {!showSampleMessages && (
            <div className="px-3 py-2.5 bg-gradient-to-r from-purple-50/90 to-fuchsia-50/50 rounded-xl border border-purple-200/70 text-[11.5px] flex items-center justify-between gap-2">
              <span className="text-purple-900 font-medium leading-snug">
                {formData.sampleMessages.length === 0
                  ? "No messages yet"
                  : `${formData.sampleMessages.length} synced with Website & Brand`}
              </span>
              <button
                type="button"
                onClick={() => setShowSampleMessages(true)}
                className="whitespace-nowrap flex-shrink-0 text-[11px] font-bold text-purple-700 hover:text-purple-950 underline underline-offset-2 transition"
              >
                Customize
              </button>
            </div>
          )}

          {/* Expanded Edit Form */}
          {showSampleMessages && (
            <div className="space-y-3 bg-gradient-to-b from-purple-50/70 via-white/80 to-purple-50/40 p-3 rounded-2xl border border-purple-200/80 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-purple-100">
                <span className="text-[11px] font-semibold text-purple-900/70">
                  Edit titles &amp; SMS text
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRegenerateSamples}
                    title="Reset sample messages to default using current brand & website"
                    className="whitespace-nowrap text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 bg-white hover:bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200 shadow-2xs transition active:scale-95"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSampleMessage}
                    title="Add a new custom sample message"
                    className="whitespace-nowrap text-[11px] font-bold text-white bg-purple-600 hover:bg-purple-700 flex items-center gap-1 px-2.5 py-1 rounded-full shadow-2xs transition active:scale-95"
                  >
                    <Plus className="w-3 h-3" />
                    Add
                  </button>
                </div>
              </div>

              {formData.sampleMessages.length === 0 ? (
                <div className="text-[11.5px] text-purple-800/70 text-center py-5 px-3 bg-white/80 rounded-xl border border-dashed border-purple-200">
                  No sample messages yet. Click <strong>+ Add</strong> to create one.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {formData.sampleMessages.map((item, idx) => {
                    const hasStop = /\bSTOP\b/i.test(item.message);
                    const charCount = item.message.length;
                    return (
                      <div
                        key={item.id}
                        className="group bg-white rounded-2xl border border-purple-100 hover:border-purple-300 shadow-2xs overflow-hidden transition-colors"
                      >
                        {/* Card Header */}
                        <div className="flex items-center gap-2 px-3 py-2 bg-purple-50/50 border-b border-purple-100/80">
                          <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 shadow-2xs">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => handleUpdateSampleMessage(item.id, "title", e.target.value)}
                            placeholder="Message title (e.g. Customer Care)"
                            className="flex-1 min-w-0 text-xs font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-purple-500 focus:outline-none py-0.5 truncate"
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteSampleMessage(item.id)}
                            title="Delete this sample message"
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition flex-shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* SMS Bubble Body */}
                        <div className="p-2.5 space-y-2">
                          <textarea
                            rows={3}
                            value={item.message}
                            onChange={(e) => handleUpdateSampleMessage(item.id, "message", e.target.value)}
                            placeholder="Enter the SMS sample message body..."
                            className="w-full px-3 py-2 text-[12px] leading-relaxed bg-slate-50/80 border border-slate-200/80 rounded-xl text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-y transition"
                          />
                          <div className="flex items-center justify-between gap-2 px-0.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                hasStop
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                  : "bg-amber-50 text-amber-700 border border-amber-200/70"
                              }`}
                            >
                              {hasStop ? (
                                <>
                                  <Check className="w-2.5 h-2.5" />
                                  STOP opt-out included
                                </>
                              ) : (
                                <>Add &quot;Reply STOP to opt out&quot;</>
                              )}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                              {charCount} chars
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={handleAddSampleMessage}
                className="w-full py-2 px-3 rounded-xl border border-dashed border-purple-300 bg-white/70 hover:bg-purple-50 text-purple-700 hover:text-purple-900 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.99]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add another sample message
              </button>
            </div>
          )}
        </div>

        {/* Consent Form Links (Optional) */}
        <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Consent Form Links (Optional)
            </span>
            <div className="flex-1 h-px bg-slate-200/80" />
          </div>
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                Privacy Policy URL
              </label>
              <div className="relative group">
                <Link2 className="w-3.5 h-3.5 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
                <input
                  type="url"
                  name="privacyPolicyUrl"
                  value={formData.privacyPolicyUrl || ""}
                  onChange={handleChange}
                  placeholder={formData.website ? `${formData.website}/privacy-policy` : "https://..."}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-amber-400 focus:ring-2 focus:ring-[#F8CE46]/35 focus:outline-none transition"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                Terms &amp; Conditions URL
              </label>
              <div className="relative group">
                <Link2 className="w-3.5 h-3.5 text-slate-400 group-focus-within:text-amber-600 absolute left-3 top-2.5 transition-colors" />
                <input
                  type="url"
                  name="termsUrl"
                  value={formData.termsUrl || ""}
                  onChange={handleChange}
                  placeholder={formData.website ? `${formData.website}/terms-and-conditions` : "https://..."}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white/90 border border-slate-200/90 rounded-xl shadow-2xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-amber-400 focus:ring-2 focus:ring-[#F8CE46]/35 focus:outline-none transition"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Highlighting Toggle Switch */}
        <div className="pt-1">
          <button
            type="button"
            role="switch"
            aria-checked={highlightFields}
            onClick={() => setHighlightFields(!highlightFields)}
            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all duration-200 active:scale-[0.99] ${
              highlightFields
                ? "bg-gradient-to-r from-[#F8CE46]/25 via-amber-50/90 to-white border-amber-400/80 shadow-xs"
                : "bg-white/70 border-slate-200 hover:bg-white"
            }`}
          >
            <div className="flex items-center gap-2 text-left min-w-0">
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 transition-colors ${
                  highlightFields ? "bg-amber-500" : "bg-slate-300"
                }`}
              />
              <span className="text-xs font-bold text-slate-800 truncate">
                Highlight dynamic fields
              </span>
            </div>
            <span
              className={`relative w-9 h-5 rounded-full flex-shrink-0 transition-colors duration-200 ${
                highlightFields ? "bg-slate-900" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full shadow-xs transition-transform duration-200 ${
                  highlightFields
                    ? "translate-x-4 bg-[#F8CE46]"
                    : "translate-x-0 bg-white"
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
