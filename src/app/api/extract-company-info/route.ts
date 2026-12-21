import { NextRequest, NextResponse } from "next/server";
import { BUSINESS_USE_CASES, BusinessUseCase } from "@/types/document";

export interface ExtractedSampleMessage {
  title: string;
  message: string;
}

export interface ExtractedOptInForm {
  purposePhrase: string;
  bullets: string[];
  conditionText: string;
}

export interface ExtractedCompanyInfo {
  legalCompany?: string;
  dba?: string;
  website?: string;
  businessAddress?: string;
  phoneNumber?: string;
  email?: string;
  businessIndustry?: string;
  selectedUseCases?: BusinessUseCase[];
  useCaseDescription?: string;
  optInWorkflow?: string;
  optInForm?: ExtractedOptInForm;
  sampleMessages?: ExtractedSampleMessage[];
}

const USE_CASES_LIST_TEXT = BUSINESS_USE_CASES.map((u) => `- "${u}"`).join("\n");

const IMAGE_EXTRACTION_PROMPT = `You are an expert A2P 10DLC compliance assistant and data extractor.
Carefully inspect the provided image (such as a 10DLC Brand Registration form, CRM screen, or company profile).
Look closely for light-grey text inside form input fields and multi-column layouts.

Step 1 — EXTRACT these fields from the image (use "" if not visible):
- legalCompany: Legal Company Name
- dba: DBA or Brand Name
- website: Website URL (include "https://" if missing)
- businessAddress: Combine "Business Address", "City", "State", and "Zipcode" into one clean line (e.g. "2736 Maple Ave., Downers Grove, Illinois 60515")
- phoneNumber: Digits and optional leading "+" only (e.g. "+16309630080")
- email: Business Email / Contact Email
- businessIndustry: Business Industry / vertical if visible (e.g. "Health Care", "Staffing", "Real Estate")

Step 2 — DECIDE Business Use-cases strictly from this allowed list ONLY, based on the ACTUAL brand information (Legal Company Name, DBA / Brand Name, Website URL, and Business Industry):
${USE_CASES_LIST_TEXT}

Decision guidelines (DO NOT blindly pick the same 3 every time — analyze the brand & industry!):
- "Two-factor Authentication": only if the business likely sends OTP/login verification codes (software, portals, finance, banking).
- "Account Notification": if the business sends account updates, application status, appointment/billing/portal alerts.
- "Customer Care": if the business provides direct customer/patient/client/candidate support & scheduling.
- "Delivery Notification": if the business ships products, delivers orders, pharmacy/meal/courier delivery, or dispatch updates.
- "Fraud Alert": only if banking, fintech, insurance, payments, or high-security accounts.
- "Higher Education": only if college, university, school, academy, training institute, or educational institution.
- "Marketing": if the business promotes offers, job openings, recruiting campaigns, events, or services.
- "Polling and Voting": only if civic/survey/election/feedback polling organizations.
- "Public Service Announcement": if healthcare, staffing/essential offices, schools, government, or utilities sending closures/weather/emergency alerts.

Return selectedUseCases containing ONLY exact strings from the list above that genuinely apply to THIS specific brand & industry (do NOT invent new names).

Step 3 — GENERATE 10DLC-compliant campaign & Opt-In Form details tailored to this company's brand, industry, and selectedUseCases:
- useCaseDescription: A clear 2-3 sentence A2P 10DLC campaign use case description explaining what types of SMS messages this business sends based on selectedUseCases. Mention the brand/DBA name and explicitly state that message frequency varies, message and data rates may apply, and users can reply STOP to opt out or HELP for assistance.
- optInWorkflow: A clear, compliant 2-3 sentence A2P 10DLC opt-in workflow / call-to-action description describing how users provide express consent (via website form checkbox, intake/authorization form, etc.) with Privacy Policy and Terms & Conditions links, plus STOP/HELP and rate disclosures.
- optInForm: Tailored content for the SMS Consent Opt-In Authorization Form PDF:
  - purposePhrase: Short phrase matching the brand's industry (e.g. "Staffing, Recruiting, and Candidate Care purposes" or "Patient Care and Appointment Notification purposes")
  - bullets: Array of 5 to 7 concise, industry-specific SMS message categories
  - conditionText: One sentence matching the industry (e.g. "Consent is not a condition of employment." for Staffing, or "Consent to receive SMS messages is not a condition of receiving medical care or services." for Healthcare)
- sampleMessages: An array of 3 tailored SMS sample messages matching the TOP selectedUseCases for this brand.
  IMPORTANT: If "Customer Care" is included, the "Customer Care" message MUST explicitly include BOTH the company's phone number AND website URL!
  Each message must naturally include the brand name, website URL (when available), and end with "Reply STOP to opt out or HELP for assistance."

Return ONLY a valid JSON object with these exact keys:
{
  "legalCompany": "",
  "dba": "",
  "website": "",
  "businessAddress": "",
  "phoneNumber": "",
  "email": "",
  "businessIndustry": "",
  "selectedUseCases": [],
  "useCaseDescription": "",
  "optInWorkflow": "",
  "optInForm": {
    "purposePhrase": "",
    "bullets": [],
    "conditionText": ""
  },
  "sampleMessages": [
    { "title": "Account notification", "message": "" },
    { "title": "Customer Care", "message": "" },
    { "title": "Marketing", "message": "" }
  ]
}`;

function buildTextOnlyPrompt(companyInfo: {
  legalCompany?: string;
  dba?: string;
  website?: string;
  businessAddress?: string;
  phoneNumber?: string;
  email?: string;
  businessIndustry?: string;
}): string {
  return `You are an expert A2P 10DLC compliance copywriter.
Based on the company details below, select the applicable Business Use-cases strictly from the allowed list, then generate tailored, carrier-compliant 10DLC campaign details, Opt-In Consent Form content, and SMS sample messages.

Company Details:
- Legal Company: ${companyInfo.legalCompany || ""}
- DBA / Brand: ${companyInfo.dba || companyInfo.legalCompany || "the business"}
- Website: ${companyInfo.website || ""}
- Industry: ${companyInfo.businessIndustry || "Infer from company name & website"}
- Address: ${companyInfo.businessAddress || ""}
- Phone: ${companyInfo.phoneNumber || ""}
- Email: ${companyInfo.email || ""}

Allowed Business Use-cases (choose ONLY exact strings from this list based on the brand's actual Legal Name, DBA, Website, and Industry — do NOT blindly pick the same 3 every time):
${USE_CASES_LIST_TEXT}

Decision guidelines:
- "Two-factor Authentication": only if login/OTP/verification codes apply.
- "Account Notification": account updates, application/portal/billing alerts.
- "Customer Care": direct client/patient/candidate support & scheduling.
- "Delivery Notification": shipping, courier, pharmacy, food, or dispatch updates.
- "Fraud Alert": only banking, finance, fintech, insurance, or high-security accounts.
- "Higher Education": only colleges, universities, schools, or training institutes.
- "Marketing": offers, job openings, recruiting campaigns, events, or promotions.
- "Polling and Voting": only civic/survey/election/polling organizations.
- "Public Service Announcement": closures, weather, emergency, or public alerts (healthcare, staffing, schools, gov, utilities).

Return ONLY a valid JSON object with these exact keys:
{
  "businessIndustry": "Inferred industry vertical (e.g. Health Care, Staffing & Recruitment, Dental, Real Estate)",
  "selectedUseCases": ["Exact values from the allowed list above that genuinely apply to THIS brand & industry"],
  "useCaseDescription": "Clear 2-3 sentence A2P 10DLC campaign use case mentioning the brand name, selected use-cases, frequency varies, msg & data rates may apply, STOP/HELP.",
  "optInWorkflow": "Clear 2-3 sentence opt-in workflow / CTA explaining express consent via web form checkbox or signed authorization form, Privacy Policy & Terms links, STOP/HELP & rate disclosures.",
  "optInForm": {
    "purposePhrase": "Short phrase matching the brand's industry",
    "bullets": ["5 to 7 concise, industry-specific SMS message categories"],
    "conditionText": "One sentence matching the industry (e.g. 'Consent is not a condition of employment.' for Staffing, or 'Consent is not a condition of receiving care.' for Healthcare)"
  },
  "sampleMessages": [
    { "title": "Matching selected use-case #1", "message": "Tailored message with brand, website URL, ending with Reply STOP to opt out or HELP for assistance." },
    { "title": "Customer Care", "message": "Tailored Customer Care message with brand, BOTH phone number (${companyInfo.phoneNumber || ""}) AND website URL (${companyInfo.website || ""}), ending with Reply STOP to opt out or HELP for assistance." },
    { "title": "Matching selected use-case #3", "message": "Tailored message with brand, website URL, ending with Reply STOP to opt out or HELP for assistance." }
  ]
}`;
}

type AiProvider = "gemini" | "groq" | "openrouter" | "nvidia";

// Sticky active key tracker, per-key daily usage & cooldown map
const cooldownUntil = new Map<string, number>();
const keyUsageToday = new Map<string, number>();
const COOLDOWN_MS = 60 * 1000;
const PER_KEY_DAILY_LIMIT = Number(process.env.GEMINI_DAILY_LIMIT_PER_KEY) || 1500;
const GROQ_DAILY_LIMIT = Number(process.env.GROQ_DAILY_LIMIT) || 1000;
const OPENROUTER_DAILY_LIMIT = Number(process.env.OPENROUTER_DAILY_LIMIT) || 1000;
const NVIDIA_DAILY_LIMIT = Number(process.env.NVIDIA_DAILY_LIMIT) || 1000;
let activeKeyIdx = 0;
let groqUsageToday = 0;
let groqCooldownUntil = 0;
let openrouterUsageToday = 0;
let openrouterCooldownUntil = 0;
let nvidiaUsageToday = 0;
let nvidiaCooldownUntil = 0;
let lastResetDate = new Date().toISOString().slice(0, 10);

const GROQ_VISION_MODELS = [
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
  "llama-3.2-90b-vision-preview",
];

const GROQ_TEXT_MODELS = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
];

const OPENROUTER_VISION_MODELS = [
  "google/gemini-2.5-flash-preview",
  "meta-llama/llama-4-scout:free",
  "google/gemma-3-27b-it:free",
  "openai/gpt-4o-mini",
];

const OPENROUTER_TEXT_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "openai/gpt-4o-mini",
];

const NVIDIA_VISION_MODELS = [
  "meta/llama-3.2-90b-vision-instruct",
  "meta/llama-3.2-11b-vision-instruct",
  "nvidia/nemotron-3.5-bolt-e4b",
];

const NVIDIA_TEXT_MODELS = [
  "nvidia/nemotron-3.5-bolt-e4b",
  "meta/llama-3.3-70b-instruct",
];

function resetIfNewDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== lastResetDate) {
    lastResetDate = today;
    keyUsageToday.clear();
    cooldownUntil.clear();
    activeKeyIdx = 0;
    groqUsageToday = 0;
    groqCooldownUntil = 0;
    openrouterUsageToday = 0;
    openrouterCooldownUntil = 0;
    nvidiaUsageToday = 0;
    nvidiaCooldownUntil = 0;
  }
}

function getPoolHealth(provider: AiProvider = "gemini") {
  resetIfNewDay();
  const now = Date.now();

  if (provider === "nvidia") {
    const nvKey = (process.env.NVIDIA_API_KEY || "").trim();
    const coolingSec =
      nvidiaCooldownUntil > now
        ? Math.ceil((nvidiaCooldownUntil - now) / 1000)
        : 0;
    const remainingPercent = !nvKey
      ? 0
      : coolingSec > 0
        ? 0
        : Math.max(
            0,
            Math.min(
              100,
              Math.round(
                ((NVIDIA_DAILY_LIMIT - nvidiaUsageToday) / NVIDIA_DAILY_LIMIT) *
                  100
              )
            )
          );

    return {
      provider: "nvidia" as AiProvider,
      totalKeys: nvKey ? 1 : 0,
      activeKeyNumber: nvKey ? 1 : 0,
      activeKeyUsed: nvidiaUsageToday,
      activeKeyLimit: NVIDIA_DAILY_LIMIT,
      activeKeyCoolingSec: coolingSec,
      remainingPercent,
    };
  }

  if (provider === "openrouter") {
    const orKey = (process.env.OPENROUTER_API_KEY || "").trim();
    const coolingSec =
      openrouterCooldownUntil > now
        ? Math.ceil((openrouterCooldownUntil - now) / 1000)
        : 0;
    const remainingPercent = !orKey
      ? 0
      : coolingSec > 0
        ? 0
        : Math.max(
            0,
            Math.min(
              100,
              Math.round(
                ((OPENROUTER_DAILY_LIMIT - openrouterUsageToday) /
                  OPENROUTER_DAILY_LIMIT) *
                  100
              )
            )
          );

    return {
      provider: "openrouter" as AiProvider,
      totalKeys: orKey ? 1 : 0,
      activeKeyNumber: orKey ? 1 : 0,
      activeKeyUsed: openrouterUsageToday,
      activeKeyLimit: OPENROUTER_DAILY_LIMIT,
      activeKeyCoolingSec: coolingSec,
      remainingPercent,
    };
  }

  if (provider === "groq") {
    const groqKey = (process.env.GROQ_API_KEY || "").trim();
    const coolingSec =
      groqCooldownUntil > now ? Math.ceil((groqCooldownUntil - now) / 1000) : 0;
    const remainingPercent = !groqKey
      ? 0
      : coolingSec > 0
        ? 0
        : Math.max(
            0,
            Math.min(
              100,
              Math.round(((GROQ_DAILY_LIMIT - groqUsageToday) / GROQ_DAILY_LIMIT) * 100)
            )
          );

    return {
      provider: "groq" as AiProvider,
      totalKeys: groqKey ? 1 : 0,
      activeKeyNumber: groqKey ? 1 : 0,
      activeKeyUsed: groqUsageToday,
      activeKeyLimit: GROQ_DAILY_LIMIT,
      activeKeyCoolingSec: coolingSec,
      remainingPercent,
    };
  }

  const allKeys = getConfiguredKeys();
  const totalKeys = allKeys.length;

  if (totalKeys === 0) {
    return {
      provider: "gemini" as AiProvider,
      totalKeys: 0,
      activeKeyNumber: 0,
      activeKeyUsed: 0,
      activeKeyLimit: PER_KEY_DAILY_LIMIT,
      activeKeyCoolingSec: 0,
      remainingPercent: 0,
    };
  }

  const safeIdx = activeKeyIdx % totalKeys;
  const activeKey = allKeys[safeIdx];
  const used = keyUsageToday.get(activeKey) || 0;
  const coolUntil = cooldownUntil.get(activeKey) || 0;
  const coolingSec = coolUntil > now ? Math.ceil((coolUntil - now) / 1000) : 0;

  const remainingPercent =
    coolingSec > 0
      ? 0
      : Math.max(
          0,
          Math.min(
            100,
            Math.round(((PER_KEY_DAILY_LIMIT - used) / PER_KEY_DAILY_LIMIT) * 100)
          )
        );

  return {
    provider: "gemini" as AiProvider,
    totalKeys,
    activeKeyNumber: safeIdx + 1,
    activeKeyUsed: used,
    activeKeyLimit: PER_KEY_DAILY_LIMIT,
    activeKeyCoolingSec: coolingSec,
    remainingPercent,
  };
}

export async function GET(req: NextRequest) {
  const providerParam = req.nextUrl.searchParams.get("provider");
  const provider: AiProvider =
    providerParam === "groq"
      ? "groq"
      : providerParam === "openrouter"
        ? "openrouter"
        : providerParam === "nvidia"
          ? "nvidia"
          : "gemini";
  return NextResponse.json(getPoolHealth(provider));
}

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
];

function getConfiguredKeys(requestApiKey?: string): string[] {
  const keys: string[] = [];
  if (requestApiKey && requestApiKey.trim()) {
    keys.push(requestApiKey.trim());
  }
  const multi = process.env.GEMINI_API_KEYS || "";
  multi
    .split(/[\n,]+/)
    .map((k) => k.trim())
    .filter(Boolean)
    .forEach((k) => {
      if (!keys.includes(k)) keys.push(k);
    });

  const single = (process.env.GEMINI_API_KEY || "").trim();
  if (single && !keys.includes(single)) {
    keys.push(single);
  }
  return keys;
}

function sanitizePhone(raw: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return digits ? (hasPlus ? "+" : "") + digits : "";
}

function sanitizeWebsite(raw: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

function sanitizeSampleMessages(raw: unknown): ExtractedSampleMessage[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned = raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as { title?: unknown; message?: unknown };
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const message = typeof obj.message === "string" ? obj.message.trim() : "";
      if (!title || !message) return null;
      return { title, message };
    })
    .filter((item): item is ExtractedSampleMessage => item !== null);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeSelectedUseCases(raw: unknown): BusinessUseCase[] {
  if (!Array.isArray(raw)) return [];
  const allowedLower = new Map<string, BusinessUseCase>(
    BUSINESS_USE_CASES.map((u) => [u.toLowerCase(), u])
  );
  const result: BusinessUseCase[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const matched = allowedLower.get(item.trim().toLowerCase());
    if (matched && !result.includes(matched)) {
      result.push(matched);
    }
  }
  return result;
}

function sanitizeOptInForm(raw: unknown): ExtractedOptInForm | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as { purposePhrase?: unknown; bullets?: unknown; conditionText?: unknown };
  const purposePhrase = typeof obj.purposePhrase === "string" ? obj.purposePhrase.trim() : "";
  const conditionText = typeof obj.conditionText === "string" ? obj.conditionText.trim() : "";
  const bullets = Array.isArray(obj.bullets)
    ? obj.bullets
        .map((b) => (typeof b === "string" ? b.trim() : ""))
        .filter(Boolean)
    : [];
  if (!purposePhrase && bullets.length === 0 && !conditionText) return undefined;
  return { purposePhrase, bullets, conditionText };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType, apiKey, companyInfo, provider: rawProvider } = body as {
      imageBase64?: string;
      mimeType?: string;
      apiKey?: string;
      provider?: AiProvider;
      companyInfo?: {
        legalCompany?: string;
        dba?: string;
        website?: string;
        businessAddress?: string;
        phoneNumber?: string;
        email?: string;
        businessIndustry?: string;
      };
    };

    const provider: AiProvider =
      rawProvider === "groq"
        ? "groq"
        : rawProvider === "openrouter"
          ? "openrouter"
          : rawProvider === "nvidia"
            ? "nvidia"
            : "gemini";

    if (!imageBase64 && !companyInfo) {
      return NextResponse.json(
        { error: "Either image data or company details are required." },
        { status: 400 }
      );
    }

    // =========================================================================
    // NVIDIA NIM AI PROVIDER (OpenAI-compatible REST API)
    // =========================================================================
    if (provider === "nvidia") {
      const nvKey = (process.env.NVIDIA_API_KEY || "").trim();
      if (!nvKey) {
        return NextResponse.json({
          fallbackToOcr: true,
          geminiError: "No NVIDIA_API_KEY configured in .env.local",
        });
      }

      const models = imageBase64 ? NVIDIA_VISION_MODELS : NVIDIA_TEXT_MODELS;
      const userContent = imageBase64
        ? [
            { type: "text", text: IMAGE_EXTRACTION_PROMPT },
            {
              type: "image_url",
              image_url: {
                url: imageBase64.startsWith("data:")
                  ? imageBase64
                  : `data:${mimeType || "image/png"};base64,${imageBase64}`,
              },
            },
          ]
        : buildTextOnlyPrompt(companyInfo || {});

      let lastNvError = "";
      for (const modelName of models) {
        try {
          const response = await fetch(
            "https://integrate.api.nvidia.com/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${nvKey}`,
              },
              body: JSON.stringify({
                model: modelName,
                temperature: 0.25,
                max_tokens: 1500,
                stream: false,
                messages: [{ role: "user", content: userContent }],
              }),
            }
          );

          if (!response.ok) {
            const errText = await response.text();
            lastNvError = `NVIDIA ${modelName} returned ${response.status}: ${errText.slice(0, 180)}`;
            if (response.status === 429) {
              nvidiaCooldownUntil = Date.now() + COOLDOWN_MS;
            }
            continue;
          }

          const result = await response.json();
          const rawText = result?.choices?.[0]?.message?.content || "";
          if (!rawText) {
            lastNvError = `NVIDIA ${modelName} returned empty content`;
            continue;
          }

          // Strip any <think>...</think> reasoning block and markdown fences
          const stripped = rawText
            .replace(/<think>[\s\S]*?<\/think>/gi, "")
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/```$/i, "")
            .trim();
          const jsonMatch = stripped.match(/\{[\s\S]*\}/);
          if (!jsonMatch) {
            lastNvError = `NVIDIA ${modelName} did not return valid JSON`;
            continue;
          }
          const parsed = JSON.parse(jsonMatch[0]) as ExtractedCompanyInfo;

          const data: ExtractedCompanyInfo = {
            legalCompany: (parsed.legalCompany || "").trim(),
            dba: (parsed.dba || "").trim(),
            website: sanitizeWebsite(parsed.website || ""),
            businessAddress: (parsed.businessAddress || "").trim(),
            phoneNumber: sanitizePhone(parsed.phoneNumber || ""),
            email: (parsed.email || "").trim(),
            businessIndustry: (parsed.businessIndustry || "").trim(),
            selectedUseCases: sanitizeSelectedUseCases(parsed.selectedUseCases),
            useCaseDescription: (parsed.useCaseDescription || "").trim(),
            optInWorkflow: (parsed.optInWorkflow || "").trim(),
            optInForm: sanitizeOptInForm(parsed.optInForm),
            sampleMessages: sanitizeSampleMessages(parsed.sampleMessages),
          };

          resetIfNewDay();
          nvidiaCooldownUntil = 0;
          nvidiaUsageToday += 1;

          return NextResponse.json({
            source: "nvidia",
            modelUsed: modelName,
            keyUsed: 1,
            totalKeys: 1,
            poolHealth: getPoolHealth("nvidia"),
            data,
          });
        } catch (err) {
          lastNvError = `NVIDIA ${modelName} error: ${err instanceof Error ? err.message : "Unknown error"}`;
          continue;
        }
      }

      return NextResponse.json({
        fallbackToOcr: true,
        geminiError: lastNvError || "NVIDIA AI request failed.",
      });
    }

    // =========================================================================
    // OPENROUTER AI PROVIDER (OpenAI-compatible REST API)
    // =========================================================================
    if (provider === "openrouter") {
      const orKey = (process.env.OPENROUTER_API_KEY || "").trim();
      if (!orKey) {
        return NextResponse.json({
          fallbackToOcr: true,
          geminiError: "No OPENROUTER_API_KEY configured in .env.local",
        });
      }

      const models = imageBase64 ? OPENROUTER_VISION_MODELS : OPENROUTER_TEXT_MODELS;
      const userContent = imageBase64
        ? [
            { type: "text", text: IMAGE_EXTRACTION_PROMPT },
            {
              type: "image_url",
              image_url: {
                url: imageBase64.startsWith("data:")
                  ? imageBase64
                  : `data:${mimeType || "image/png"};base64,${imageBase64}`,
              },
            },
          ]
        : buildTextOnlyPrompt(companyInfo || {});

      let lastOrError = "";
      for (const modelName of models) {
        try {
          const response = await fetch(
            "https://openrouter.ai/api/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${orKey}`,
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Compliance Doc Generator",
              },
              body: JSON.stringify({
                model: modelName,
                temperature: 0.25,
                response_format: { type: "json_object" },
                messages: [{ role: "user", content: userContent }],
              }),
            }
          );

          if (!response.ok) {
            const errText = await response.text();
            lastOrError = `OpenRouter ${modelName} returned ${response.status}: ${errText.slice(0, 180)}`;
            if (response.status === 429) {
              openrouterCooldownUntil = Date.now() + COOLDOWN_MS;
            }
            continue;
          }

          const result = await response.json();
          const rawText = result?.choices?.[0]?.message?.content || "";
          if (!rawText) {
            lastOrError = `OpenRouter ${modelName} returned empty content`;
            continue;
          }

          const cleanedJson = rawText
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/```$/i, "")
            .trim();
          const parsed = JSON.parse(cleanedJson) as ExtractedCompanyInfo;

          const data: ExtractedCompanyInfo = {
            legalCompany: (parsed.legalCompany || "").trim(),
            dba: (parsed.dba || "").trim(),
            website: sanitizeWebsite(parsed.website || ""),
            businessAddress: (parsed.businessAddress || "").trim(),
            phoneNumber: sanitizePhone(parsed.phoneNumber || ""),
            email: (parsed.email || "").trim(),
            businessIndustry: (parsed.businessIndustry || "").trim(),
            selectedUseCases: sanitizeSelectedUseCases(parsed.selectedUseCases),
            useCaseDescription: (parsed.useCaseDescription || "").trim(),
            optInWorkflow: (parsed.optInWorkflow || "").trim(),
            optInForm: sanitizeOptInForm(parsed.optInForm),
            sampleMessages: sanitizeSampleMessages(parsed.sampleMessages),
          };

          resetIfNewDay();
          openrouterCooldownUntil = 0;
          openrouterUsageToday += 1;

          return NextResponse.json({
            source: "openrouter",
            modelUsed: modelName,
            keyUsed: 1,
            totalKeys: 1,
            poolHealth: getPoolHealth("openrouter"),
            data,
          });
        } catch (err) {
          lastOrError = `OpenRouter ${modelName} error: ${err instanceof Error ? err.message : "Unknown error"}`;
          continue;
        }
      }

      return NextResponse.json({
        fallbackToOcr: true,
        geminiError: lastOrError || "OpenRouter request failed.",
      });
    }

    // =========================================================================
    // GROQ AI PROVIDER (OpenAI-compatible REST API)
    // =========================================================================
    if (provider === "groq") {
      const groqKey = (process.env.GROQ_API_KEY || "").trim();
      if (!groqKey) {
        return NextResponse.json({
          fallbackToOcr: true,
          geminiError: "No GROQ_API_KEY configured in .env.local",
        });
      }

      const isVision = Boolean(imageBase64);
      const preferredModels = isVision ? GROQ_VISION_MODELS : GROQ_TEXT_MODELS;

      // Dynamically discover live models on this Groq account (so renamed/retired models never break!)
      let discoveredModels: string[] = [];
      try {
        const listRes = await fetch("https://api.groq.com/openai/v1/models", {
          headers: { Authorization: `Bearer ${groqKey}` },
        });
        if (listRes.ok) {
          const listJson = await listRes.json();
          const ids: string[] = (listJson?.data || [])
            .map((m: { id?: string }) => m.id || "")
            .filter(Boolean);

          const nonChatRe = /(whisper|tts|playai|guard|embed|audio|distil-whisper|orpheus|moderation)/i;
          const chatIds = ids.filter((id) => !nonChatRe.test(id));

          if (isVision) {
            const visionIds = chatIds.filter((id) =>
              /(vision|scout|maverick|llama-4|qwen.*vl|gemma)/i.test(id)
            );
            discoveredModels = [...visionIds, ...chatIds.filter((id) => !visionIds.includes(id))];
          } else {
            const priorityRe = /(gpt-oss|llama-4|llama-3|qwen|kimi|gemma|mistral|deepseek)/i;
            const preferred = chatIds.filter((id) => priorityRe.test(id));
            discoveredModels = [...preferred, ...chatIds.filter((id) => !preferred.includes(id))];
          }
        }
      } catch {
        // Fallback to static list if /models lookup fails
      }

      const models = Array.from(new Set([...preferredModels, ...discoveredModels]));
      const userContent = imageBase64
        ? [
            { type: "text", text: IMAGE_EXTRACTION_PROMPT },
            {
              type: "image_url",
              image_url: {
                url: imageBase64.startsWith("data:")
                  ? imageBase64
                  : `data:${mimeType || "image/png"};base64,${imageBase64}`,
              },
            },
          ]
        : buildTextOnlyPrompt(companyInfo || {});

      let lastGroqError = "";
      for (const modelName of models) {
        try {
          const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${groqKey}`,
              },
              body: JSON.stringify({
                model: modelName,
                temperature: 0.25,
                response_format: { type: "json_object" },
                messages: [{ role: "user", content: userContent }],
              }),
            }
          );

          if (!response.ok) {
            const errText = await response.text();
            lastGroqError = `Groq ${modelName} returned ${response.status}: ${errText.slice(0, 180)}`;
            if (response.status === 429) {
              groqCooldownUntil = Date.now() + COOLDOWN_MS;
              break;
            }
            continue;
          }

          const result = await response.json();
          const rawText = result?.choices?.[0]?.message?.content || "";
          if (!rawText) {
            lastGroqError = `Groq ${modelName} returned empty content`;
            continue;
          }

          const cleanedJson = rawText
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/```$/i, "")
            .trim();
          const parsed = JSON.parse(cleanedJson) as ExtractedCompanyInfo;

          const data: ExtractedCompanyInfo = {
            legalCompany: (parsed.legalCompany || "").trim(),
            dba: (parsed.dba || "").trim(),
            website: sanitizeWebsite(parsed.website || ""),
            businessAddress: (parsed.businessAddress || "").trim(),
            phoneNumber: sanitizePhone(parsed.phoneNumber || ""),
            email: (parsed.email || "").trim(),
            businessIndustry: (parsed.businessIndustry || "").trim(),
            selectedUseCases: sanitizeSelectedUseCases(parsed.selectedUseCases),
            useCaseDescription: (parsed.useCaseDescription || "").trim(),
            optInWorkflow: (parsed.optInWorkflow || "").trim(),
            optInForm: sanitizeOptInForm(parsed.optInForm),
            sampleMessages: sanitizeSampleMessages(parsed.sampleMessages),
          };

          resetIfNewDay();
          groqCooldownUntil = 0;
          groqUsageToday += 1;

          return NextResponse.json({
            source: "groq",
            modelUsed: modelName,
            keyUsed: 1,
            totalKeys: 1,
            poolHealth: getPoolHealth("groq"),
            data,
          });
        } catch (err) {
          lastGroqError = `Groq ${modelName} error: ${err instanceof Error ? err.message : "Unknown error"}`;
          continue;
        }
      }

      return NextResponse.json({
        fallbackToOcr: true,
        geminiError: lastGroqError || "Groq AI request failed.",
      });
    }

    const allKeys = getConfiguredKeys(apiKey);

    if (allKeys.length === 0) {
      return NextResponse.json({
        fallbackToOcr: true,
        reason: "No Gemini API keys configured",
      });
    }

    const parts: Array<Record<string, unknown>> = [];
    if (imageBase64) {
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
      parts.push({ text: IMAGE_EXTRACTION_PROMPT });
      parts.push({
        inlineData: {
          mimeType: mimeType || "image/png",
          data: cleanBase64,
        },
      });
    } else if (companyInfo) {
      parts.push({ text: buildTextOnlyPrompt(companyInfo) });
    }

    const requestBody = JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: "application/json",
      },
    });

    resetIfNewDay();
    const now = Date.now();
    // Sticky order: always try the current active key first until it hits 429/error, then move to the next key
    const orderedIndices: number[] = [];
    for (let offset = 0; offset < allKeys.length; offset++) {
      orderedIndices.push((activeKeyIdx + offset) % allKeys.length);
    }
    const healthyIndices = orderedIndices.filter(
      (idx) => (cooldownUntil.get(allKeys[idx]) || 0) <= now
    );
    const tryOrder = healthyIndices.length > 0 ? healthyIndices : orderedIndices;

    let lastError = "";

    for (const modelName of GEMINI_MODELS) {
      let modelNotFound = false;

      for (const idx of tryOrder) {
        const currentKey = allKeys[idx];
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
              currentKey
            )}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: requestBody,
            }
          );

          if (!response.ok) {
            const errText = await response.text();
            lastError = `Model ${modelName} / Key #${idx + 1} returned ${response.status}: ${errText.slice(0, 180)}`;

            if (response.status === 404) {
              modelNotFound = true;
              break;
            }

            if (
              response.status === 429 ||
              response.status === 403 ||
              response.status === 401 ||
              response.status >= 500
            ) {
              cooldownUntil.set(
                currentKey,
                Date.now() + (response.status === 429 ? COOLDOWN_MS : COOLDOWN_MS * 5)
              );
              continue;
            }
            continue;
          }

          const result = await response.json();
          const rawText =
            result?.candidates?.[0]?.content?.parts?.[0]?.text || "";

          if (!rawText) {
            lastError = `Model ${modelName} / Key #${idx + 1} returned an empty response`;
            continue;
          }

          const cleanedJson = rawText
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/```$/i, "")
            .trim();

          const parsed = JSON.parse(cleanedJson) as ExtractedCompanyInfo;

          const data: ExtractedCompanyInfo = {
            legalCompany: (parsed.legalCompany || "").trim(),
            dba: (parsed.dba || "").trim(),
            website: sanitizeWebsite(parsed.website || ""),
            businessAddress: (parsed.businessAddress || "").trim(),
            phoneNumber: sanitizePhone(parsed.phoneNumber || ""),
            email: (parsed.email || "").trim(),
            businessIndustry: (parsed.businessIndustry || "").trim(),
            selectedUseCases: sanitizeSelectedUseCases(parsed.selectedUseCases),
            useCaseDescription: (parsed.useCaseDescription || "").trim(),
            optInWorkflow: (parsed.optInWorkflow || "").trim(),
            optInForm: sanitizeOptInForm(parsed.optInForm),
            sampleMessages: sanitizeSampleMessages(parsed.sampleMessages),
          };

          // Keep this key active until it hits limit/error, and track its daily usage
          activeKeyIdx = idx;
          cooldownUntil.delete(currentKey);
          keyUsageToday.set(currentKey, (keyUsageToday.get(currentKey) || 0) + 1);

          return NextResponse.json({
            source: "gemini",
            modelUsed: modelName,
            keyUsed: idx + 1,
            totalKeys: allKeys.length,
            poolHealth: getPoolHealth(),
            data,
          });
        } catch (err) {
          lastError = `Model ${modelName} / Key #${idx + 1} error: ${err instanceof Error ? err.message : "Unknown error"}`;
          continue;
        }
      }

      if (!modelNotFound) {
        break;
      }
    }

    return NextResponse.json({
      fallbackToOcr: true,
      geminiError: lastError || "All configured Gemini API keys failed or hit quota.",
    });
  } catch (error) {
    console.error("Extract company info error:", error);
    return NextResponse.json({
      fallbackToOcr: true,
      geminiError: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
