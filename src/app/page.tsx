"use client";

import React, { useEffect, useRef, useState } from "react";
import { CompanyInfo, INITIAL_COMPANY_DATA, ActiveDocType } from "../types/document";
import { DocumentForm } from "../components/DocumentForm";
import { DocumentViewer } from "../components/DocumentViewer";
import { AiAssistantPanel } from "../components/AiAssistantPanel";
import { LiquidGlassPanel } from "../components/ui/liquid-glass-panel";
import { 
  Sparkles, 
  Download,
  AlertTriangle,
  X
} from "lucide-react";
import { downloadAllPdfsZip } from "../utils/pdfGenerator";

export default function Home() {
  const [formData, setFormData] = useState<CompanyInfo>(INITIAL_COMPANY_DATA);
  const [activeDoc, setActiveDoc] = useState<ActiveDocType>("terms");
  const [highlightFields, setHighlightFields] = useState<boolean>(true);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [orgAlert, setOrgAlert] = useState<{ website: string; id: number } | null>(null);
  const [orgSecondsLeft, setOrgSecondsLeft] = useState<number>(5);
  const orgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const orgIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const dismissOrgAlert = () => {
    if (orgTimerRef.current) clearTimeout(orgTimerRef.current);
    if (orgIntervalRef.current) clearInterval(orgIntervalRef.current);
    setOrgAlert(null);
  };

  const triggerOrgDomainAlert = (website: string) => {
    if (orgTimerRef.current) clearTimeout(orgTimerRef.current);
    if (orgIntervalRef.current) clearInterval(orgIntervalRef.current);
    setOrgSecondsLeft(5);
    setOrgAlert({ website, id: Date.now() });

    orgIntervalRef.current = setInterval(() => {
      setOrgSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    orgTimerRef.current = setTimeout(() => {
      if (orgIntervalRef.current) clearInterval(orgIntervalRef.current);
      setOrgAlert(null);
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (orgTimerRef.current) clearTimeout(orgTimerRef.current);
      if (orgIntervalRef.current) clearInterval(orgIntervalRef.current);
    };
  }, []);

  const handleDownloadAll = async () => {
    try {
      setIsZipping(true);
      await downloadAllPdfsZip(formData);
    } catch (e) {
      console.error(e);
      alert("Error generating PDF ZIP");
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden flex flex-col bg-gradient-to-br from-sky-100/70 via-slate-100 to-amber-50/70">
      {/* Subtle Ambient Aura behind Liquid Glass Sidebars */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-300/35 blur-3xl" />
        <div className="absolute bottom-[-80px] left-1/4 w-96 h-96 rounded-full bg-sky-200/40 blur-3xl" />
        <div className="absolute top-1/4 -right-24 w-96 h-96 rounded-full bg-amber-200/45 blur-3xl" />
        <div className="absolute -bottom-24 right-1/4 w-80 h-80 rounded-full bg-purple-200/35 blur-3xl" />
      </div>

      {/* Top Fixed Header */}
      <header className="relative h-14 flex-shrink-0 z-30 bg-white/75 backdrop-blur-md border-b border-white/70 shadow-xs">
        <div className="h-full w-full max-w-[2600px] mx-auto px-4 sm:px-6 2xl:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <img
              src="/emitrr-logo.png"
              alt="Emitrr"
              className="h-7 w-auto object-contain flex-shrink-0"
            />
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                A2P 10DLC Document Generator & PDF Editor
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500">
                Privacy Policy • SMS Terms & Conditions • SMS Consent Opt-In
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handleDownloadAll}
              disabled={isZipping}
              className="px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-black bg-[#F8CE46] hover:bg-[#f0c22e] rounded-lg flex items-center gap-2.5 shadow-sm transition active:scale-95 disabled:opacity-60"
            >
              <span>{isZipping ? "Generating..." : "Download All 3 (ZIP)"}</span>
              <span className="w-5 h-5 rounded-full bg-black flex items-center justify-center flex-shrink-0">
                <Download className="w-3 h-3 text-[#F8CE46]" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Pane Liquid Glass Layout: Left (Form) | Middle (Docs) | Right (AI Assistant) */}
      <div className="relative z-10 flex-1 h-[calc(100vh-3.5rem)] max-w-[2600px] w-full mx-auto p-3 2xl:p-4 flex flex-col lg:flex-row gap-3 2xl:gap-4 overflow-hidden">
        {/* Left Liquid Glass Sidebar: Company & Contact Details */}
        <LiquidGlassPanel
          side="left"
          title="Company Details"
          subtitle="Form & document fields"
          icon={
            <img
              src="/company-details-logo.png"
              alt="Company Details"
              className="w-6 h-6 object-contain"
            />
          }
          accentClass="bg-white/90 border border-slate-200/80"
          expandedWidthClass="lg:w-[325px] xl:w-[355px] 2xl:w-[400px] min-[2200px]:w-[450px]"
        >
          <DocumentForm
            formData={formData}
            onChange={setFormData}
            highlightFields={highlightFields}
            setHighlightFields={setHighlightFields}
            onOrgDomainDetected={triggerOrgDomainAlert}
          />

          {/* Quick Guidance Card */}
          <div className="bg-white/60 backdrop-blur-xs border border-white/80 rounded-2xl p-3.5 text-xs text-indigo-950 space-y-1.5 shadow-2xs">
            <div className="font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              How it works:
            </div>
            <ol className="list-decimal pl-4 space-y-1 text-slate-700 leading-relaxed text-[11px]">
              <li>Edit company details on the <strong>left</strong> or paste a screenshot on the <strong>right</strong>.</li>
              <li>Preview &amp; edit all 3 live compliance docs in the <strong>middle</strong>.</li>
              <li>Click <strong>Google Docs</strong> for a shareable link, or download PDF/DOCX/ZIP.</li>
            </ol>
          </div>
        </LiquidGlassPanel>

        {/* Middle Column: Live Document Preview */}
        <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
          <DocumentViewer
            formData={formData}
            setFormData={setFormData}
            activeDoc={activeDoc}
            setActiveDoc={setActiveDoc}
            highlightFields={highlightFields}
          />
        </div>

        {/* Right Liquid Glass Sidebar: AI Assistant */}
        <LiquidGlassPanel
          side="right"
          title="AI Assistant"
          subtitle="Scan, Use-case & Opt-In"
          icon={
            <img
              src="/ai-logos/ai-assistant.png"
              alt="AI Assistant"
              className="w-6 h-6 object-contain"
            />
          }
          accentClass="bg-white/90 border border-slate-200/80"
          expandedWidthClass="lg:w-[315px] xl:w-[345px] 2xl:w-[390px] min-[2200px]:w-[440px]"
        >
          <AiAssistantPanel
            formData={formData}
            setFormData={setFormData}
            onOrgDomainDetected={triggerOrgDomainAlert}
          />
        </LiquidGlassPanel>
      </div>

      {/* Full-Screen 5-Second Alert when uploaded screenshot has a .org domain */}
      {orgAlert && (
        <div
          key={orgAlert.id}
          className="fixed inset-0 z-[100] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="org-alert-title"
        >
          <div className="org-alert-card relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-amber-400 overflow-hidden">
            {/* Close button */}
            <button
              type="button"
              onClick={dismissOrgAlert}
              aria-label="Close alert"
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-7 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center shadow-sm">
                <AlertTriangle className="w-9 h-9 text-amber-600" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700">
                  .org Domain Detected
                </span>
                <h2
                  id="org-alert-title"
                  className="text-2xl font-extrabold text-slate-900 leading-tight pt-1"
                >
                  First double check with &ldquo;Aditi K Mam&rdquo;
                </h2>
                <p className="text-sm text-slate-600 pt-1 break-all">
                  Website found:{" "}
                  <span className="font-semibold text-slate-900 bg-amber-100 px-2 py-0.5 rounded-md">
                    {orgAlert.website}
                  </span>
                </p>
              </div>

              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={dismissOrgAlert}
                  className="px-6 py-2.5 rounded-xl bg-[#F8CE46] hover:bg-[#f0c22e] text-slate-950 font-bold text-sm shadow-sm transition active:scale-95"
                >
                  Got it ({orgSecondsLeft}s)
                </button>
              </div>
            </div>

            {/* 5-second shrinking countdown bar */}
            <div className="h-1.5 w-full bg-amber-100">
              <div className="org-alert-bar h-full bg-amber-500" />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
