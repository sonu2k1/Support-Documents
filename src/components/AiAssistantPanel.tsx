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
} from "lucide-react";

interface AiAssistantPanelProps {
  formData: CompanyInfo;
  setFormData: (data: CompanyInfo) => void;
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  formData,
  setFormData,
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
  const [optInAiError, setOptInAiError] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [aiProvider, setAiProvider] = useState<AiProvider>("gemini");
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
    setOptInAiError("");
    try {
      localStorage.setItem("preferred_ai_provider", next);
    } catch {
      // ignore storage errors
    }
  };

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
        const { data, source, filledCount } = result;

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
          privacyPolicyUrl: nextPrivacyUrl,
          termsUrl: nextTermsUrl,
          sampleMessages: updatedSamples,
        });

        setExtractStatus({
          type: "success",
          message:
            source === "gemini"
              ? `Gemini filled ${filledCount} fields + Use Case, Opt-In & Sample Messages`
              : source === "groq"
                ? `Groq filled ${filledCount} fields + Use Case, Opt-In & Sample Messages`
                : source === "openrouter"
                  ? `OpenRouter filled ${filledCount} fields + Use Case, Opt-In & Sample Messages`
                  : source === "nvidia"
                    ? `NVIDIA filled ${filledCount} fields + Use Case, Opt-In & Sample Messages`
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
    [formData, setFormData, aiProvider, refreshPoolHealth]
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
          <div className="w-8 h-8 rounded-lg bg-[#F8CE46] flex items-center justify-center shadow-xs flex-shrink-0">
            <Sparkles className="w-4 h-4 text-black" />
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

        {/* AI Provider Dropdown: Gemini | Groq | OpenRouter | NVIDIA */}
        <div className="space-y-1">
          <label
            htmlFor="ai-provider-select"
            className="block text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 px-0.5"
          >
            AI Model Provider
          </label>
          <select
            id="ai-provider-select"
            value={aiProvider}
            onChange={(e) => handleSwitchProvider(e.target.value as AiProvider)}
            className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white/80 hover:bg-white border border-slate-200/90 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-400 cursor-pointer transition"
          >
            <option value="gemini">Gemini AI (Google • 9 Keys)</option>
            <option value="groq">Groq AI (Llama 4 Vision / 70B)</option>
            <option value="openrouter">OpenRouter (Multi-Model)</option>
            <option value="nvidia">NVIDIA AI (Nemotron / Vision)</option>
          </select>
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
          <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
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
                Synced to SMS Consent Form (Temp 1 &amp; Temp 2)
              </span>
            )}
          </div>
        )}
      </div>

      {/* Select Business Use-cases (9 Official Options) */}
      <div className="bg-white/70 backdrop-blur-xs rounded-2xl border border-white/80 shadow-xs p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-1">
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              Business Use-cases ({(formData.selectedUseCases || []).length}/9)
            </h3>
            <p className="text-[10.5px] text-slate-500">
              Auto-selected from brand info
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
              className="px-2 py-1 text-[10.5px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg flex items-center gap-1 transition"
            >
              {copiedKey === "selectedUseCases" ? (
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
          )}
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {BUSINESS_USE_CASES.map((uc) => {
            const isChecked = (formData.selectedUseCases || []).includes(uc);
            return (
              <label
                key={uc}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11.5px] cursor-pointer transition select-none ${
                  isChecked
                    ? "bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold"
                    : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleUseCase(uc)}
                  className="w-3.5 h-3.5 flex-shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="leading-tight">{uc}</span>
              </label>
            );
          })}
        </div>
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
