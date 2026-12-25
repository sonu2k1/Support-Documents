import React, { useState, useEffect, useRef } from "react";
import { CompanyInfo, ActiveDocType, CONSENT_TEMPLATES, ConsentTemplateId, getConsentTemplateConfig } from "../types/document";
import { PrivacyPolicyDoc } from "./PrivacyPolicyDoc";
import { TermsConditionsDoc } from "./TermsConditionsDoc";
import { ConsentFormDoc } from "./ConsentFormDoc";
import { GradientActionButton } from "./ui/gradient-menu";
import { downloadPdf, downloadPdfFromEditedElement, downloadAllPdfsZip } from "../utils/pdfGenerator";
import { downloadDocx } from "../utils/docxGenerator";
import { getStructuredDocumentData } from "../utils/textExtractor";
import { 
  FileText, 
  Download, 
  Printer, 
  Archive, 
  ShieldCheck, 
  CheckCircle2, 
  FileCheck2,
  ZoomIn,
  ZoomOut,
  Cloud,
  Loader2,
  ExternalLink,
  Copy,
  Check,
  X,
  AlertCircle,
  RotateCcw,
  RefreshCw,
  LayoutTemplate,
  ChevronDown
} from "lucide-react";

interface DocumentViewerProps {
  formData: CompanyInfo;
  setFormData: (data: CompanyInfo) => void;
  activeDoc: ActiveDocType;
  setActiveDoc: (doc: ActiveDocType) => void;
  highlightFields: boolean;
}

export const DocumentViewer: React.FC<DocumentViewerProps> = ({
  formData,
  setFormData,
  activeDoc,
  setActiveDoc,
  highlightFields,
}) => {
  const [zoom, setZoom] = useState<number>(100);
  const [isDownloading, setIsDownloading] = useState(false);

  // Manual full-document editing state
  const docContainerRef = useRef<HTMLDivElement>(null);
  const [isEditingManually, setIsEditingManually] = useState<boolean>(false);
  const [manualHtmlOverrides, setManualHtmlOverrides] = useState<
    Partial<Record<ActiveDocType, string>>
  >({});
  const [docResetKey, setDocResetKey] = useState<number>(0);
  const [showTemplateMenu, setShowTemplateMenu] = useState<boolean>(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState<boolean>(false);
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  // Sliding yellow pill indicator for document tabs
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<ActiveDocType, HTMLButtonElement | null>>({
    privacy: null,
    terms: null,
    consent: null,
  });
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    const updateIndicator = () => {
      const container = tabsContainerRef.current;
      const activeBtn = tabRefs.current[activeDoc];
      if (!container || !activeBtn) return;
      const left = activeBtn.offsetLeft;
      const width = activeBtn.offsetWidth;
      setTabIndicator({ left, width, ready: true });
    };

    updateIndicator();
    const container = tabsContainerRef.current;
    if (!container || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateIndicator);
      return () => window.removeEventListener("resize", updateIndicator);
    }
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeDoc]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(e.target as Node)
      ) {
        setShowDownloadMenu(false);
      }
    };
    if (showDownloadMenu) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [showDownloadMenu]);

  const currentConsentTemplate = getConsentTemplateConfig(formData.consentTemplate);

  const handleSelectConsentTemplate = (templateId: ConsentTemplateId) => {
    setFormData({
      ...formData,
      consentTemplate: templateId,
    });
    // Clear manual override on consent form so the newly chosen template renders
    setManualHtmlOverrides((prev) => {
      if (!prev.consent) return prev;
      const next = { ...prev };
      delete next.consent;
      return next;
    });
    setDocResetKey((k) => k + 1);
    setIsEditingManually(false);
    setShowTemplateMenu(false);
  };

  const saveCurrentManualEdits = () => {
    if (isEditingManually && docContainerRef.current) {
      setManualHtmlOverrides((prev) => ({
        ...prev,
        [activeDoc]: docContainerRef.current!.innerHTML,
      }));
    }
  };

  const handleToggleEditManually = () => {
    if (isEditingManually) {
      saveCurrentManualEdits();
      setIsEditingManually(false);
    } else {
      setIsEditingManually(true);
    }
  };

  const handleResetManualEdits = () => {
    setManualHtmlOverrides((prev) => {
      const next = { ...prev };
      delete next[activeDoc];
      return next;
    });
    setDocResetKey((k) => k + 1);
    setIsEditingManually(false);
  };

  const [slideDir, setSlideDir] = useState<"right" | "left">("right");

  const handleSwitchDoc = (doc: ActiveDocType) => {
    if (doc === activeDoc) return;
    const order: ActiveDocType[] = ["privacy", "terms", "consent"];
    setSlideDir(order.indexOf(doc) > order.indexOf(activeDoc) ? "right" : "left");
    saveCurrentManualEdits();
    setIsEditingManually(false);
    setShowTemplateMenu(false);
    setActiveDoc(doc);
  };

  // Google Doc Integration States
  const defaultWebhookUrl = "https://script.google.com/a/macros/emitrr.com/s/AKfycbxwWOIA3j-zT097hVF3pUHqigm5e6b9AHurtxSSmk1rU2F_7xY_6zGJIQvigSCzxWlmTw/exec";
  const [webhookUrl, setWebhookUrl] = useState<string>(defaultWebhookUrl);
  const [isCreatingDoc, setIsCreatingDoc] = useState<boolean>(false);
  const [docModalOpen, setDocModalOpen] = useState<boolean>(false);
  const [createdDocUrl, setCreatedDocUrl] = useState<string>("");
  const [docError, setDocError] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [createdDocsByCompany, setCreatedDocsByCompany] = useState<Record<string, string>>({});

  // Unique key per company + active document so "Recreate" only shows for the SAME company & doc
  const companyDocKey = `${formData.legalCompany.trim().toLowerCase()}|${formData.dba.trim().toLowerCase()}|${formData.website.trim().toLowerCase()}::${activeDoc}`;
  const isDocAlreadyCreated = Boolean(createdDocsByCompany[companyDocKey]);

  useEffect(() => {
    const saved = localStorage.getItem("gapps_script_url");
    if (saved) {
      setWebhookUrl(saved);
    }
  }, []);

  const handleCreateGoogleDoc = async () => {
    setDocModalOpen(true);
    setIsCreatingDoc(true);
    setDocError("");
    setCreatedDocUrl("");

    try {
      const hasOverride = Boolean(manualHtmlOverrides[activeDoc]) || isEditingManually;
      const { title, content, blocks } = getStructuredDocumentData(
        activeDoc,
        formData,
        hasOverride ? docContainerRef.current : null
      );

      const res = await fetch("/api/create-google-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          blocks,
          webhookUrl,
        }),
      });

      const data = await res.json();

      if (data.success && data.url) {
        setCreatedDocUrl(data.url);
        setCreatedDocsByCompany((prev) => ({
          ...prev,
          [companyDocKey]: data.url,
        }));
        // Automatically set this URL in the Consent Form links
        if (activeDoc === "privacy") {
          setFormData({
            ...formData,
            privacyPolicyUrl: data.url,
          });
        } else if (activeDoc === "terms") {
          setFormData({
            ...formData,
            termsUrl: data.url,
          });
        }
      } else {
        if (data.error === "AUTH_REQUIRED") {
          setDocError(
            "Google Apps Script Authorization required: Please ensure 'Who has access' in the Apps Script Deployment settings is set to 'Anyone' (or deploy from a personal @gmail.com account)."
          );
        } else {
          setDocError(data.error || "Failed to generate Google Doc. Check script deployment.");
        }
      }
    } catch (err: any) {
      setDocError(err.message || "Network error while connecting to Google Apps Script.");
    } finally {
      setIsCreatingDoc(false);
    }
  };

  const handleCopyLink = () => {
    if (createdDocUrl) {
      navigator.clipboard.writeText(createdDocUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveWebhook = (url: string) => {
    setWebhookUrl(url);
    localStorage.setItem("gapps_script_url", url);
  };

  const handleDownloadPdf = () => {
    const hasOverride = Boolean(manualHtmlOverrides[activeDoc]) || isEditingManually;
    if (hasOverride && docContainerRef.current) {
      downloadPdfFromEditedElement(activeDoc, formData, docContainerRef.current);
    } else {
      downloadPdf(activeDoc, formData);
    }
  };

  const handleDownloadDocx = async () => {
    if (activeDoc === "privacy" || activeDoc === "terms") {
      await downloadDocx(activeDoc, formData);
    }
  };

  const handleDownloadAllZip = async () => {
    try {
      setIsDownloading(true);
      await downloadAllPdfsZip(formData);
    } catch (e) {
      console.error(e);
      alert("Failed to create ZIP file.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-slate-200/70 rounded-2xl border border-slate-200 overflow-hidden shadow-sm relative">
      {/* Top Bar with Document Tabs */}
      <div className="flex-shrink-0 bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {/* Document Selection Tabs */}
        <div
          ref={tabsContainerRef}
          className="relative flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
        >
          {/* Sliding Yellow Active Pill */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-[#F8CE46] shadow-sm transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
            style={{
              width: `${tabIndicator.width}px`,
              transform: `translateX(${tabIndicator.left}px)`,
              opacity: tabIndicator.ready ? 1 : 0,
            }}
          />

          <button
            ref={(el) => {
              tabRefs.current.privacy = el;
            }}
            onClick={() => handleSwitchDoc("privacy")}
            className={`relative z-10 px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors duration-200 ${
              activeDoc === "privacy"
                ? "text-slate-950"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            1. Privacy Policy
          </button>
          <button
            ref={(el) => {
              tabRefs.current.terms = el;
            }}
            onClick={() => handleSwitchDoc("terms")}
            className={`relative z-10 px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors duration-200 ${
              activeDoc === "terms"
                ? "text-slate-950"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            2. SMS Terms & Conditions
          </button>
          <button
            ref={(el) => {
              tabRefs.current.consent = el;
            }}
            onClick={() => handleSwitchDoc("consent")}
            className={`relative z-10 px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors duration-200 ${
              activeDoc === "consent"
                ? "text-slate-950"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            3. SMS Consent Form
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Zoom slider controls */}
          <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 rounded-xl px-2 py-1 text-xs text-slate-600 mr-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(70, z - 10))}
              className="p-1 hover:bg-white rounded-md transition"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={70}
              max={200}
              step={1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Document zoom level"
              className="zoom-slider w-20"
              style={{
                background: `linear-gradient(to right, #F8CE46 0%, #F8CE46 ${((zoom - 70) / 130) * 100}%, #cbd5e1 ${((zoom - 70) / 130) * 100}%, #cbd5e1 100%)`,
              }}
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(200, z + 10))}
              className="p-1 hover:bg-white rounded-md transition"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              title="Click to reset zoom to 100%"
              className="w-10 text-center font-mono text-[11px] font-semibold text-slate-700 hover:bg-white rounded-md py-0.5 transition"
            >
              {zoom}%
            </button>
          </div>

          {/* Google Docs Link / Recreate Button */}
          <GradientActionButton
            label={isDocAlreadyCreated ? "Recreate" : "Google Docs"}
            title={
              isDocAlreadyCreated
                ? "Google Doc already created for this company — click to recreate"
                : "Create live Google Doc link in your Google Drive"
            }
            icon={
              isDocAlreadyCreated ? (
                <RefreshCw className="w-4 h-4 text-blue-700 flex-shrink-0" />
              ) : (
                <img
                  src="/google-docs-icon.png"
                  alt="Google Docs"
                  className="w-4 h-4 object-contain flex-shrink-0"
                />
              )
            }
            gradientFrom={isDocAlreadyCreated ? "#f59e0b" : "#4285F4"}
            gradientTo={isDocAlreadyCreated ? "#2563eb" : "#1a73e8"}
            hoverWidthClass={isDocAlreadyCreated ? "hover:w-[116px]" : "hover:w-[126px]"}
            baseClass={
              isDocAlreadyCreated
                ? "bg-blue-50 border border-blue-300 shadow-sm"
                : undefined
            }
            onClick={handleCreateGoogleDoc}
          />

          {/* Combined Download & Print Dropdown */}
          <div ref={downloadMenuRef} className="relative">
            <GradientActionButton
              label="Download"
              title="Download PDF, DOCX, or Print"
              icon={<Download className="w-4 h-4 text-black" />}
              gradientFrom="#F8CE46"
              gradientTo="#f59e0b"
              hoverWidthClass="hover:w-[118px]"
              hoverTextClass="text-black"
              baseClass="bg-[#F8CE46] border border-amber-300 shadow-sm"
              onClick={() => setShowDownloadMenu((v) => !v)}
            />

            {showDownloadMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200 p-1.5 z-40">
                <button
                  type="button"
                  onClick={() => {
                    handleDownloadPdf();
                    setShowDownloadMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-amber-50 text-slate-800 text-xs font-semibold flex items-center gap-2 transition"
                >
                  <Download className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>Download PDF (.pdf)</span>
                </button>

                {(activeDoc === "privacy" || activeDoc === "terms") && (
                  <button
                    type="button"
                    onClick={() => {
                      handleDownloadDocx();
                      setShowDownloadMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50 text-slate-800 text-xs font-semibold flex items-center gap-2 transition"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    <span>Download Word (.docx)</span>
                  </button>
                )}

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={() => {
                    handlePrint();
                    setShowDownloadMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-purple-50 text-slate-800 text-xs font-semibold flex items-center gap-2 transition"
                >
                  <Printer className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
                  <span>Print Document</span>
                </button>
              </div>
            )}
          </div>

          {/* Download All 3 ZIP */}
          <GradientActionButton
            label={isDownloading ? "Bundling..." : "All 3 ZIP"}
            title="Download all 3 documents as PDF in a ZIP bundle"
            icon={<Archive className="w-4 h-4 text-emerald-600" />}
            gradientFrom="#10b981"
            gradientTo="#06b6d4"
            hoverWidthClass="hover:w-[112px]"
            baseClass="bg-emerald-50 border border-emerald-200 shadow-sm"
            disabled={isDownloading}
            onClick={handleDownloadAllZip}
          />
        </div>
      </div>

      {/* Document Content Viewport */}
      <div className="relative flex-1 overflow-auto p-4 sm:p-6 flex flex-col items-center custom-scrollbar">
        {/* Top-Right Floating Edit Manually Controls */}
        <div className="sticky top-0 z-20 w-full flex justify-end items-center gap-2 mb-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2">
            {isEditingManually && (
              <span className="hidden sm:inline text-[11px] font-medium text-purple-700 bg-white/95 backdrop-blur-xs border border-purple-200 px-3 py-1.5 rounded-full shadow-xs">
                Click anywhere in doc to edit
              </span>
            )}
            {Boolean(manualHtmlOverrides[activeDoc]) && (
              <button
                type="button"
                onClick={handleResetManualEdits}
                title="Discard manual edits and restore template"
                className="h-10 px-3 text-xs font-semibold text-rose-600 bg-white/95 hover:bg-rose-50 border border-rose-200 rounded-full shadow-sm flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Edits
              </button>
            )}

            {/* Template Switcher (Only for SMS Consent Form) */}
            {activeDoc === "consent" && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowTemplateMenu((v) => !v)}
                  title="Change SMS Consent Form template"
                  className="h-10 px-3.5 text-xs font-semibold text-slate-800 bg-white/95 hover:bg-slate-50 border border-slate-200 rounded-full shadow-md flex items-center gap-1.5 transition active:scale-95"
                >
                  <LayoutTemplate className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                  <span className="whitespace-nowrap">Template: {currentConsentTemplate.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                </button>

                {showTemplateMenu && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-30">
                    <div className="px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      Choose Consent Form Template
                    </div>
                    {CONSENT_TEMPLATES.map((tpl) => {
                      const isSelected = currentConsentTemplate.id === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectConsentTemplate(tpl.id)}
                          className={`w-full text-left px-3 py-2 rounded-xl transition flex items-start justify-between gap-2 ${
                            isSelected
                              ? "bg-indigo-50 text-indigo-900"
                              : "hover:bg-slate-50 text-slate-700"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold flex items-center gap-1.5">
                              {tpl.name}
                            </div>
                            <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                              {tpl.description}
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleEditManually}
              title={isEditingManually ? "Save manual edits" : "Edit document manually"}
              className={`group h-10 rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all duration-300 ease-out active:scale-95 ${
                isEditingManually
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white px-4 gap-1.5"
                  : "bg-[#F8CE46] hover:bg-[#f0c22e] text-black px-2.5 hover:px-3.5"
              }`}
            >
              {isEditingManually ? (
                <>
                  <Check className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs font-semibold whitespace-nowrap">Done Editing</span>
                </>
              ) : (
                <>
                  <img
                    src="/edit-manually-icon.png"
                    alt="Edit Manually"
                    className="w-5 h-5 object-contain flex-shrink-0 transition-transform duration-300 ease-out group-hover:scale-110"
                  />
                  <span className="max-w-0 opacity-0 group-hover:max-w-[120px] group-hover:opacity-100 group-hover:ml-2 overflow-hidden whitespace-nowrap text-xs font-semibold text-black transition-all duration-300 ease-out">
                    Edit Manually
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        <div
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: "top center",
            transition: "transform 0.15s ease",
          }}
          className="w-full max-w-[850px] pb-16"
        >
          <div
            ref={docContainerRef}
            key={`${activeDoc}-${docResetKey}`}
            contentEditable={isEditingManually}
            suppressContentEditableWarning={true}
            className={`transition-all rounded-sm ${
              slideDir === "right" ? "doc-switch-right" : "doc-switch-left"
            } ${
              isEditingManually
                ? "ring-2 ring-purple-500/70 ring-offset-4 ring-offset-slate-200/70 outline-none cursor-text"
                : ""
            }`}
          >
            {manualHtmlOverrides[activeDoc] ? (
              <div
                dangerouslySetInnerHTML={{
                  __html: manualHtmlOverrides[activeDoc] || "",
                }}
              />
            ) : (
              <>
                {activeDoc === "privacy" && (
                  <PrivacyPolicyDoc info={formData} highlight={highlightFields} />
                )}
                {activeDoc === "terms" && (
                  <TermsConditionsDoc info={formData} highlight={highlightFields} />
                )}
                {activeDoc === "consent" && (
                  <ConsentFormDoc info={formData} highlight={highlightFields} />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Info Bar */}
      <div className="flex-shrink-0 bg-white border-t border-slate-200 px-5 py-2 text-xs text-slate-500 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>A2P / 10DLC Compliance Formats</span>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          3-Pane Live View
        </div>
      </div>

      {/* ======================================================== */}
      {/* GOOGLE DOC GENERATION MODAL                              */}
      {/* ======================================================== */}
      {docModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-doc-modal-title"
          onClick={() => !isCreatingDoc && setDocModalOpen(false)}
        >
          <div
            className="org-alert-card relative bg-white/95 backdrop-blur-xl rounded-3xl max-w-lg w-full shadow-2xl border border-white/80 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top gradient accent strip */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#4285F4] via-[#6366f1] to-[#10b981]" />

            <div className="p-6 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center shadow-xs flex-shrink-0">
                    <img
                      src="/google-docs-icon.png"
                      alt="Google Docs"
                      className="w-6 h-6 object-contain"
                    />
                  </div>
                  <div>
                    <h3
                      id="google-doc-modal-title"
                      className="font-extrabold text-slate-900 text-base leading-tight"
                    >
                      Google Doc Link Generator
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeDoc === "privacy"
                        ? "1. Privacy Policy"
                        : activeDoc === "terms"
                          ? "2. SMS Terms & Conditions"
                          : "3. SMS Consent Form"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDocModalOpen(false)}
                  aria-label="Close modal"
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Loading State */}
              {isCreatingDoc && (
                <div className="py-10 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-2xl border-2 border-blue-100 border-t-blue-600 animate-spin" />
                    <img
                      src="/google-docs-icon.png"
                      alt="Google Docs"
                      className="w-7 h-7 object-contain"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">
                      Creating live Google Doc...
                    </p>
                    <p className="text-xs text-slate-500 max-w-xs">
                      Generating styled document in Google Drive and preparing a shareable link
                    </p>
                  </div>
                </div>
              )}

              {/* Success State */}
              {!isCreatingDoc && createdDocUrl && (
                <div className="space-y-5">
                  <div className="bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200/80 rounded-2xl p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-sm flex-shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="text-xs space-y-1 min-w-0">
                      <p className="font-bold text-emerald-950 text-sm">
                        Document ready to share!
                      </p>
                      <p className="text-emerald-800 leading-relaxed">
                        {activeDoc === "consent" ? (
                          <>Your shareable SMS Consent Form link has been created.</>
                        ) : (
                          <>
                            Automatically synced to your{" "}
                            <strong className="text-emerald-950">SMS Consent Form</strong>{" "}
                            as the{" "}
                            <span className="font-semibold underline decoration-emerald-400 underline-offset-2">
                              {activeDoc === "privacy"
                                ? "Privacy Policy Link"
                                : "Terms & Conditions Link"}
                            </span>
                            .
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Shareable Link Box */}
                  <div className="space-y-2">
                    <label className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <span>Shareable Google Docs Link</span>
                      <span className="text-emerald-600 normal-case font-semibold tracking-normal">
                        Anyone with link
                      </span>
                    </label>
                    <div className="flex items-center gap-2 p-1.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/15 transition">
                      <input
                        type="text"
                        readOnly
                        value={createdDocUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono bg-transparent text-slate-800 focus:outline-none truncate"
                      />
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className={`px-3.5 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 transition active:scale-95 flex-shrink-0 ${
                          copied
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-slate-900 hover:bg-slate-800 text-white shadow-sm"
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <a
                      href={createdDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-200/80 flex items-center gap-1.5 transition active:scale-95"
                    >
                      <span>Open Google Doc</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setDocModalOpen(false)}
                      className="px-5 py-2.5 text-xs font-bold bg-[#F8CE46] hover:bg-[#f0c22e] text-slate-950 rounded-xl shadow-sm transition active:scale-95"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}

              {/* Error State */}
              {!isCreatingDoc && docError && (
                <div className="space-y-4">
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-sm flex-shrink-0">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-rose-950 space-y-1">
                      <p className="font-bold text-sm">Authorization Notice</p>
                      <p className="text-rose-800 leading-relaxed break-words">{docError}</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2 text-xs text-slate-700">
                    <p className="font-bold text-slate-900">How to fix in 1 minute:</p>
                    <ol className="list-decimal pl-4 space-y-1 text-slate-600 text-[11.5px] leading-relaxed">
                      <li>Open your Google Apps Script project.</li>
                      <li>Click <strong>Deploy ➔ Manage deployments ➔ Edit (Pencil icon)</strong>.</li>
                      <li>Under <strong>&quot;Who has access&quot;</strong>, change from <em>&quot;Anyone within emitrr.com&quot;</em> to <strong>&quot;Anyone&quot;</strong>.</li>
                      <li>Click <strong>Deploy</strong> and retry.</li>
                    </ol>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Google Apps Script Web App URL
                    </label>
                    <input
                      type="url"
                      value={webhookUrl}
                      onChange={(e) => handleSaveWebhook(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDocModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateGoogleDoc}
                      className="px-5 py-2 text-xs font-bold bg-[#F8CE46] hover:bg-[#f0c22e] text-slate-950 rounded-xl shadow-sm transition active:scale-95"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
