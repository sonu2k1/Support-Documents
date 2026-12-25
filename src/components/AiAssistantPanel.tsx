"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  CompanyInfo,
  SampleMessageItem,
  BUSINESS_USE_CASES,
  BusinessUseCase,
} from "../types/document";
import {
  extractCompanyInfoFromImage,
  generateOptInWithAi,
  fileToDataUrl,
  isOrgDomain,
  type AiProvider,
} from "../utils/imageExtractor";
import {
  Sparkles,
  ImagePlus,
  Loader2,
  X,
  Copy,
  Check,
  MessageSquareText,
  ChevronDown,
  ShieldCheck,
  Bell,
  Headphones,
  Truck,
  ShieldAlert,
  GraduationCap,
  Megaphone,
  Vote,
  Radio,
} from "lucide-react";

const USE_CASE_ICONS: Record<BusinessUseCase, React.ComponentType<{ className?: string }>> = {
  "Two-factor Authentication": ShieldCheck,
  "Account Notification": Bell,
  "Customer Care": Headphones,
  "Delivery Notification": Truck,
  "Fraud Alert": ShieldAlert,
  "Higher Education": GraduationCap,
  Marketing: Megaphone,
  "Polling and Voting": Vote,
  "Public Service Announcement": Radio,
};

const AI_PROVIDERS: Array<{
  id: AiProvider;
  name: string;
  subtitle: string;
  logo: string;
  activeBgClass: string;
  activeTextClass: string;
}> = [
  {
    id: "gemini",
    name: "Gemini AI",
    subtitle: "Google • 9 Keys pool",
    logo: "/ai-logos/gemini.png",
    activeBgClass: "bg-indigo-50/90 border-indigo-200",
    activeTextClass: "text-indigo-900",
  },
  {
    id: "groq",
    name: "Groq AI",
    subtitle: "Llama 4 Vision / 70B",
    logo: "/ai-logos/groq.png",
    activeBgClass: "bg-orange-50/90 border-orange-200",
    activeTextClass: "text-orange-900",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    subtitle: "Multi-Model gateway",
    logo: "/ai-logos/openrouter.png",
    activeBgClass: "bg-purple-50/90 border-purple-200",
    activeTextClass: "text-purple-900",
  },
  {
    id: "nvidia",
    name: "NVIDIA AI",
    subtitle: "Nemotron / Llama Vision",
    logo: "/ai-logos/nvidia.png",
    activeBgClass: "bg-emerald-50/90 border-emerald-200",
    activeTextClass: "text-emerald-900",
  },
];

interface AiAssistantPanelProps {
  formData: CompanyInfo;
  setFormData: (data: CompanyInfo) => void;
  onOrgDomainDetected?: (website: string) => void;
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  formData,
  setFormData,
  onOrgDomainDetected,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [extractStatus, setExtractStatus] = useState<{
    type: "success" | "error";
    message: string;
    previewUrl?: string;
  } | null>(null);

  const [isGeneratingOptIn, setIsGeneratingOptIn] = useState<boolean>(false);
  const [isGeneratingSelected, setIsGeneratingSelected] = useState<boolean>(false);

  const handleGenerateForSelectedUseCases = async () => {
    const selected = formData.selectedUseCases || [];
    if (selected.length === 0) return;

    setIsGeneratingSelected(true);
    setOptInAiError("");
    try {
      const { data } = await generateOptInWithAi(
        {
          legalCompany: formData.legalCompany,
          dba: formData.dba,
          website: formData.website,
          businessAddress: formData.businessAddress,
          phoneNumber: formData.phoneNumber,
          email: formData.email,
          businessIndustry: formData.businessIndustry,
          selectedUseCases: selected,
        },
        aiProvider
      );

      const updatedSamples: SampleMessageItem[] =
        data.sampleMessages && data.sampleMessages.length > 0
          ? data.sampleMessages.map((m, idx) => ({
              id: `ai-selected-sample-${idx}-${Date.now()}`,
              title: m.title,
              message: m.message,
            }))
          : formData.sampleMessages;

      setFormData({
        ...formData,
        businessIndustry: data.businessIndustry || formData.businessIndustry,
        selectedUseCases: selected,
        useCaseDescription: data.useCaseDescription || formData.useCaseDescription,
        optInWorkflow: data.optInWorkflow || formData.optInWorkflow,
        optInForm: data.optInForm || formData.optInForm,
        privacyPolicyContent:
          data.privacyPolicyContent || formData.privacyPolicyContent,
        sampleMessages: updatedSamples,
      });
    } catch (err) {
      setOptInAiError(
        err instanceof Error
          ? err.message
          : "Failed to generate sample messages for selected use-cases."
      );
    } finally {
      setIsGeneratingSelected(false);
      refreshPoolHealth(aiProvider);
    }
  };
  const [optInAiError, setOptInAiError] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [aiProvider, setAiProvider] = useState<AiProvider>("gemini");
  const [showProviderMenu, setShowProviderMenu] = useState<boolean>(false);
  const providerMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        providerMenuRef.current &&
        !providerMenuRef.current.contains(e.target as Node)
      ) {
        setShowProviderMenu(false);
      }
    };
    if (showProviderMenu) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showProviderMenu]);
  const [poolHealth, setPoolHealth] = useState<{
    provider?: AiProvider;
    totalKeys: number;
    activeKeyNumber: number;
    activeKeyUsed: number;
    activeKeyLimit: number;
    activeKeyCoolingSec: number;
    remainingPercent: number;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("preferred_ai_provider");
      if (
        saved === "groq" ||
        saved === "gemini" ||
        saved === "openrouter" ||
        saved === "nvidia"
      ) {
        setAiProvider(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSwitchProvider = (next: AiProvider) => {
    setAiProvider(next);
    setShowProviderMenu(false);
    setOptInAiError("");
    try {
      localStorage.setItem("preferred_ai_provider", next);
    } catch {
      // ignore storage errors
    }
  };

  const activeProviderMeta =
    AI_PROVIDERS.find((p) => p.id === aiProvider) || AI_PROVIDERS[0];

  const refreshPoolHealth = useCallback(async (targetProvider: AiProvider) => {
    try {
      const res = await fetch(`/api/extract-company-info?provider=${targetProvider}`);
      if (res.ok) {
        const json = await res.json();
        setPoolHealth(json);
      }
    } catch {
      // ignore health check errors
    }
  }, []);

  useEffect(() => {
    refreshPoolHealth(aiProvider);
  }, [aiProvider, refreshPoolHealth]);

  const handleCopy = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleUseCase = (uc: BusinessUseCase) => {
    const current = formData.selectedUseCases || [];
    const next = current.includes(uc)
      ? current.filter((item) => item !== uc)
      : [...current, uc];
    setFormData({
      ...formData,
      selectedUseCases: next,
    });
  };

  const processScreenshotFile = useCallback(
    async (file: File | Blob) => {
      if (!file.type.startsWith("image/")) {
        setExtractStatus({
          type: "error",
          message: "Please upload a valid image file (PNG, JPG, WebP).",
        });
        return;
      }

      setIsExtracting(true);
      setExtractStatus(null);
      setOptInAiError("");

      try {
        const previewUrl = await fileToDataUrl(file);
        const result = await extractCompanyInfoFromImage(file, aiProvider);
        const { data, source, filledCount, websiteAnalyzed } = result;

        if (filledCount === 0) {
          setExtractStatus({
            type: "error",
            message:
              "Could not detect company fields in this image. Please try a clearer screenshot.",
            previewUrl,
          });
          return;
        }

        const nextLegal = data.legalCompany || formData.legalCompany;
        const nextDba = data.dba || formData.dba;
        const nextWebsite = data.website || formData.website;
        const nextAddress = data.businessAddress || formData.businessAddress;
        const nextPhone = data.phoneNumber || formData.phoneNumber;
        const nextEmail = data.email || formData.email;
        const nextIndustry = data.businessIndustry || formData.businessIndustry;
        const nextUseCase = data.useCaseDescription || formData.useCaseDescription;
        const nextOptIn = data.optInWorkflow || formData.optInWorkflow;

        const oldUrl = formData.website.trim();
        const oldBrand = formData.dba.trim();
        const updatedSamples: SampleMessageItem[] =
          data.sampleMessages && data.sampleMessages.length > 0
            ? data.sampleMessages.map((m, idx) => ({
                id: `ai-sample-${idx}-${Date.now()}`,
                title: m.title,
                message: m.message,
              }))
            : formData.sampleMessages.map((item) => {
                let msg = item.message;
                if (nextWebsite && oldUrl && msg.includes(oldUrl)) {
                  msg = msg.replaceAll(oldUrl, nextWebsite);
                } else if (nextWebsite) {
                  msg = msg.replace(/https?:\/\/[^\s]+(?=[.,]?(\s|$))/gi, nextWebsite);
                }
                if (nextDba && oldBrand && msg.includes(oldBrand)) {
                  msg = msg.replaceAll(oldBrand, nextDba);
                }
                return { ...item, message: msg };
              });

        const cleanSite = nextWebsite.replace(/\/+$/, "");
        const nextPrivacyUrl =
          !formData.privacyPolicyUrl || formData.privacyPolicyUrl.includes("example.com")
            ? `${cleanSite}/privacy-policy`
            : formData.privacyPolicyUrl;
        const nextTermsUrl =
          !formData.termsUrl || formData.termsUrl.includes("example.com")
            ? `${cleanSite}/terms-and-conditions`
            : formData.termsUrl;

        setFormData({
          ...formData,
          legalCompany: nextLegal,
          dba: nextDba,
          website: nextWebsite,
          businessAddress: nextAddress,
          phoneNumber: nextPhone,
          email: nextEmail,
          businessIndustry: nextIndustry,
          selectedUseCases:
            data.selectedUseCases && data.selectedUseCases.length > 0
              ? data.selectedUseCases
              : formData.selectedUseCases,
          useCaseDescription: nextUseCase,
          optInWorkflow: nextOptIn,
          optInForm: data.optInForm || formData.optInForm,
        privacyPolicyContent:
          data.privacyPolicyContent || formData.privacyPolicyContent,
          privacyPolicyUrl: nextPrivacyUrl,
          termsUrl: nextTermsUrl,
          sampleMessages: updatedSamples,
        });

        if (data.website && isOrgDomain(data.website)) {
          onOrgDomainDetected?.(data.website.trim());
        }

        const websiteBadge = websiteAnalyzed ? " • Website analyzed" : "";
        setExtractStatus({
          type: "success",
          message:
            source === "gemini"
              ? `Gemini filled ${filledCount} fields + Use Case, Opt-In & Sample Messages${websiteBadge}`
              : source === "groq"
                ? `Groq filled ${filledCount} fields + Use Case, Opt-In & Sample Messages${websiteBadge}`
                : source === "openrouter"
                  ? `OpenRouter filled ${filledCount} fields + Use Case, Opt-In & Sample Messages${websiteBadge}`
                  : source === "nvidia"
                    ? `NVIDIA filled ${filledCount} fields + Use Case, Opt-In & Sample Messages${websiteBadge}`
                    : `Auto-filled ${filledCount} field${filledCount > 1 ? "s" : ""} (Offline OCR)`,
          previewUrl,
        });
      } catch (err) {
        setExtractStatus({
          type: "error",
          message:
            err instanceof Error ? err.message : "Failed to extract info from image.",
        });
      } finally {
        setIsExtracting(false);
        refreshPoolHealth(aiProvider);
      }
    },
    [formData, setFormData, aiProvider, refreshPoolHealth, onOrgDomainDetected]
  );

  // Global Cmd+V / Ctrl+V paste listener
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            processScreenshotFile(blob);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [processScreenshotFile]);

  const handleGenerateOptInAi = async () => {
    setIsGeneratingOptIn(true);
    setOptInAiError("");
    try {
      const { data } = await generateOptInWithAi(
        {
          legalCompany: formData.legalCompany,
          dba: formData.dba,
          website: formData.website,
          businessAddress: formData.businessAddress,
          phoneNumber: formData.phoneNumber,
          email: formData.email,
          businessIndustry: formData.businessIndustry,
        },
        aiProvider
      );

      const updatedSamples: SampleMessageItem[] =
        data.sampleMessages && data.sampleMessages.length > 0
          ? data.sampleMessages.map((m, idx) => ({
              id: `ai-optin-sample-${idx}-${Date.now()}`,
              title: m.title,
              message: m.message,
            }))
          : formData.sampleMessages;

      setFormData({
        ...formData,
        businessIndustry: data.businessIndustry || formData.businessIndustry,
        selectedUseCases:
          data.selectedUseCases && data.selectedUseCases.length > 0
            ? data.selectedUseCases
            : formData.selectedUseCases,
        useCaseDescription: data.useCaseDescription || formData.useCaseDescription,
        optInWorkflow: data.optInWorkflow || formData.optInWorkflow,
        optInForm: data.optInForm || formData.optInForm,
        privacyPolicyContent:
          data.privacyPolicyContent || formData.privacyPolicyContent,
        sampleMessages: updatedSamples,
      });
    } catch (err) {
      setOptInAiError(
        err instanceof Error ? err.message : "Failed to generate Opt-In with AI."
      );
    } finally {
      setIsGeneratingOptIn(false);
      refreshPoolHealth(aiProvider);
    }
  };

  const handleUpdateSampleMessage = (id: string, val: string) => {
    setFormData({
      ...formData,
      sampleMessages: formData.sampleMessages.map((item) =>
        item.id === id ? { ...item, message: val } : item
      ),
    });
  };

  return (
    <div className="w-full space-y-3.5 pb-6">
      {/* Header Banner */}
      <div className="bg-white/70 backdrop-blur-xs rounded-2xl border border-white/80 shadow-xs p-3.5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/90 border border-slate-200/80 flex items-center justify-center shadow-xs flex-shrink-0 p-1">
            <img
              src="/ai-logos/ai-assistant.png"
              alt="AI Assistant"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 leading-tight">
              AI Assistant
            </h2>
            <p className="text-[11px] text-slate-500">
              Screenshot scan, Use-case &amp; Opt-In AI
            </p>
          </div>
        </div>

        {/* Custom AI Model Provider Dropdown (Matches App UI) */}
        <div ref={providerMenuRef} className="relative space-y-1">
          <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 px-0.5">
            AI Model Provider
          </span>

          <button
            type="button"
            onClick={() => setShowProviderMenu((v) => !v)}
            className="w-full px-3 py-2 bg-white/85 hover:bg-white border border-slate-200/90 rounded-xl shadow-2xs flex items-center justify-between gap-2 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center flex-shrink-0 p-0.5 shadow-2xs">
                <img
                  src={activeProviderMeta.logo}
                  alt={activeProviderMeta.name}
                  className="w-4 h-4 object-contain"
                />
              </div>
              <div className="text-left min-w-0">
                <div className="text-xs font-bold text-slate-800 truncate leading-tight">
                  {activeProviderMeta.name}
                </div>
                <div className="text-[10px] text-slate-500 truncate leading-tight">
                  {activeProviderMeta.subtitle}
                </div>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform duration-200 ${
                showProviderMenu ? "rotate-180 text-slate-700" : ""
              }`}
            />
          </button>

          {showProviderMenu && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-xl p-1.5 z-40 space-y-1">
              {AI_PROVIDERS.map((provider) => {
                const isSelected = provider.id === aiProvider;
                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => handleSwitchProvider(provider.id)}
                    className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? `${provider.activeBgClass} ${provider.activeTextClass}`
                        : "border-transparent hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-6 h-6 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center flex-shrink-0 p-0.5 shadow-2xs">
                        <img
                          src={provider.logo}
                          alt={provider.name}
                          className="w-4 h-4 object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate leading-tight">
                          {provider.name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate leading-tight">
                          {provider.subtitle}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 flex-shrink-0 text-current" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* AI Key Pool Availability Meter */}
        {poolHealth && (
          <div className="bg-white/60 border border-white/80 rounded-xl p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700">
                AI Capacity Remaining
              </span>
              <span
                className={`font-bold ${
                  poolHealth.remainingPercent >= 60
                    ? "text-emerald-700"
                    : poolHealth.remainingPercent >= 30
                      ? "text-amber-700"
                      : "text-rose-700"
                }`}
              >
                {poolHealth.remainingPercent}%
              </span>
            </div>
            <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  poolHealth.remainingPercent >= 60
                    ? "bg-emerald-500"
                    : poolHealth.remainingPercent >= 30
                      ? "bg-amber-500"
                      : "bg-rose-500"
                }`}
                style={{ width: `${poolHealth.remainingPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-semibold text-slate-600">
                Active: Key #{poolHealth.activeKeyNumber} / {poolHealth.totalKeys}
                {poolHealth.activeKeyCoolingSec > 0
                  ? ` (cooling ${poolHealth.activeKeyCoolingSec}s)`
                  : ""}
              </span>
              <span>
                {poolHealth.activeKeyUsed} / {poolHealth.activeKeyLimit} used
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerateOptInAi}
          disabled={isGeneratingOptIn}
          className="w-full px-3 py-2 text-xs font-semibold text-black bg-[#F8CE46] hover:bg-[#f0c22e] rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 disabled:opacity-60"
        >
          {isGeneratingOptIn ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Generate Opt-In with AI
            </>
          )}
        </button>

        {/* Auto-Fill from Screenshot Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processScreenshotFile(file);
          }}
          className={`rounded-xl border-2 border-dashed p-3 transition-all ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/70"
              : "border-slate-200 bg-slate-50/80 hover:border-indigo-300 hover:bg-indigo-50/30"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processScreenshotFile(file);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            disabled={isExtracting}
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2.5 text-left disabled:opacity-60"
          >
            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 shadow-xs">
              {isExtracting ? (
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
              ) : (
                <ImagePlus className="w-4 h-4 text-indigo-600" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-800 truncate">
                {isExtracting ? "Scanning screenshot..." : "Auto-Fill from Screenshot"}
              </div>
              <div className="text-[10.5px] text-slate-500 leading-tight">
                Upload, drop, or paste (Cmd+V)
              </div>
            </div>
          </button>

          {extractStatus && (
            <div
              className={`mt-3 px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 ${
                extractStatus.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {extractStatus.previewUrl && (
                  <img
                    src={extractStatus.previewUrl}
                    alt="Uploaded screenshot"
                    className="w-7 h-7 rounded object-cover border border-black/10 flex-shrink-0"
                  />
                )}
                <span className="font-medium">{extractStatus.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setExtractStatus(null)}
                className="p-0.5 hover:bg-black/5 rounded flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {optInAiError && (
          <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 break-words overflow-hidden">
            {optInAiError}
          </div>
        )}

        {/* Active Industry & Sync Badges */}
        {(formData.businessIndustry || formData.optInForm) && (
          <div className="flex flex-wrap items-center gap-2">
            {formData.businessIndustry && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                Industry: {formData.businessIndustry}
              </span>
            )}
            {formData.optInForm && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Synced to SMS Consent Form (Temp 1, 2 &amp; 3)
              </span>
            )}
          </div>
        )}
      </div>

      {/* Select Business Use-cases (9 Official Options) */}
      <div className="bg-white/75 backdrop-blur-md rounded-2xl border border-white/90 shadow-sm p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-extrabold text-slate-900 tracking-tight">
                Business Use-cases
              </h3>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-[#F8CE46] tabular-nums">
                {(formData.selectedUseCases || []).length}/9
              </span>
            </div>
            <p className="text-[10.5px] text-slate-500">
              Select use-cases &amp; generate matching samples
            </p>
          </div>
          {(formData.selectedUseCases || []).length > 0 && (
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  "selectedUseCases",
                  (formData.selectedUseCases || []).join(", ")
                )
              }
              className={`px-2.5 py-1 text-[10.5px] font-bold rounded-full border flex items-center gap-1 transition active:scale-95 ${
                copiedKey === "selectedUseCases"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs"
              }`}
            >
              {copiedKey === "selectedUseCases" ? (
                <>
                  <Check className="w-3 h-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  Copy
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {BUSINESS_USE_CASES.map((uc) => {
            const isChecked = (formData.selectedUseCases || []).includes(uc);
            const Icon = USE_CASE_ICONS[uc];
            return (
              <button
                key={uc}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => handleToggleUseCase(uc)}
                className={`group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-left transition-all duration-200 ease-out active:scale-[0.98] ${
                  isChecked
                    ? "bg-gradient-to-r from-[#F8CE46]/25 via-amber-50/90 to-white border-amber-400/80 shadow-xs"
                    : "bg-white/65 border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-2xs"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors duration-200 ${
                    isChecked
                      ? "bg-[#F8CE46] text-slate-950 shadow-2xs"
                      : "bg-slate-100 text-slate-500 group-hover:bg-slate-200/80 group-hover:text-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span
                  className={`flex-1 min-w-0 text-[11.5px] leading-tight truncate transition-colors ${
                    isChecked
                      ? "font-bold text-slate-950"
                      : "font-medium text-slate-700 group-hover:text-slate-900"
                  }`}
                >
                  {uc}
                </span>
                <span
                  className={`w-4 h-4 rounded-md flex items-center justify-center flex-shrink-0 border transition-all duration-200 ${
                    isChecked
                      ? "bg-slate-900 border-slate-900 text-[#F8CE46] scale-100"
                      : "bg-white border-slate-300 text-transparent group-hover:border-slate-400 scale-95"
                  }`}
                >
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              </button>
            );
          })}
        </div>

        {(formData.selectedUseCases || []).length > 0 && (
          <button
            type="button"
            disabled={isGeneratingSelected || isGeneratingOptIn || isExtracting}
            onClick={handleGenerateForSelectedUseCases}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F8CE46] to-amber-400 hover:from-[#f0c22e] hover:to-amber-300 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm hover:shadow transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
          >
            {isGeneratingSelected ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating samples...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate Samples for Selected</span>
                <span className="px-1.5 py-0.5 rounded-full bg-slate-900 text-[#F8CE46] text-[10px] font-bold tabular-nums leading-none">
                  {(formData.selectedUseCases || []).length}
                </span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Use Case Description & Opt-In Workflow */}
      <div className="bg-white/70 backdrop-blur-xs rounded-2xl border border-white/80 shadow-xs p-3.5 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900">
              Use Case Description
            </h3>
            <button
              type="button"
              onClick={() => handleCopy("useCase", formData.useCaseDescription || "")}
              disabled={!formData.useCaseDescription}
              className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 disabled:opacity-40"
            >
              {copiedKey === "useCase" ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  Copy
                </>
              )}
            </button>
          </div>
          <textarea
            rows={4}
            value={formData.useCaseDescription || ""}
            onChange={(e) =>
              setFormData({ ...formData, useCaseDescription: e.target.value })
            }
            placeholder="Paste a screenshot or click 'Generate Opt-In with AI'..."
            className="w-full px-2.5 py-2 text-[11.5px] bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 leading-relaxed resize-y"
          />
        </div>

        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900">
              Opt-In Workflow / CTA
            </h3>
            <button
              type="button"
              onClick={() => handleCopy("optIn", formData.optInWorkflow || "")}
              disabled={!formData.optInWorkflow}
              className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 disabled:opacity-40"
            >
              {copiedKey === "optIn" ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  Copy
                </>
              )}
            </button>
          </div>
          <textarea
            rows={4}
            value={formData.optInWorkflow || ""}
            onChange={(e) =>
              setFormData({ ...formData, optInWorkflow: e.target.value })
            }
            placeholder="Paste a screenshot or click 'Generate Opt-In with AI'..."
            className="w-full px-2.5 py-2 text-[11.5px] bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 leading-relaxed resize-y"
          />
        </div>
      </div>

      {/* Tailored Sample SMS Messages */}
      <div className="bg-white/70 backdrop-blur-xs rounded-2xl border border-white/80 shadow-xs p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <MessageSquareText className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-bold text-slate-900">
            Sample SMS Messages ({formData.sampleMessages.length})
          </h3>
        </div>
        <div className="space-y-2.5">
          {formData.sampleMessages.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-xl bg-purple-50/60 border border-purple-200/80 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-900">
                  {item.title}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.message)}
                  className="text-[11px] font-semibold text-purple-700 hover:text-purple-950 flex items-center gap-1"
                >
                  {copiedKey === item.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <textarea
                rows={3}
                value={item.message}
                onChange={(e) => handleUpdateSampleMessage(item.id, e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400/30 focus:border-purple-400 text-slate-800 leading-relaxed resize-y"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
