import { NextRequest, NextResponse } from "next/server";
import { BUSINESS_USE_CASES, BusinessUseCase } from "@/types/document";
import { fetchWebsiteSummary } from "@/utils/websiteResearch";

export interface ExtractedSampleMessage {
  title: string;
  message: string;
}

export interface ExtractedOptInForm {
  purposePhrase: string;
  bullets: string[];
  conditionText: string;
}

export interface ExtractedPrivacyPolicyContent {
  informationWeCollect: string;
  howWeUseBullets: string[];
  smsCommunications: string;
  consentText: string;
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
  privacyPolicyContent?: ExtractedPrivacyPolicyContent;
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
- optInWorkflow: A clear, carrier-verified 2-3 sentence A2P 10DLC opt-in workflow / call-to-action description learned from approved Opt-In Authorization forms: explicitly state how users provide express consent (via website form checkbox or signed SMS Consent & Opt-In Authorization form with separate Agree / Do Not Wish to Receive checkboxes), mention Privacy Policy and Terms & Conditions links, state that "message frequency may vary depending on your interactions and preferences", "message and data rates may apply", "reply HELP for assistance or STOP at any time to opt out", "consent is not a condition of employment or receiving services" (tailored to industry), and "mobile phone numbers and SMS consent are not sold, rented, or shared with third parties or affiliates for marketing purposes."
- optInForm: Tailored content learned from 10DLC-verified "SMS Consent & Opt-In Authorization" PDFs:
  - purposePhrase: Short phrase matching the brand's industry and selected use-cases (e.g. "Customer Care, Account Notifications, and Marketing purposes" or "Staffing, Recruiting, and Candidate Care purposes")
  - bullets: Array of 6 to 8 concise, specific, carrier-friendly SMS message categories covering the brand's selected use-cases (e.g. for Customer Care: "Responses to patient/customer questions and general service inquiries.", "Assistance with scheduling, rescheduling, and canceling appointments.", "Follow-ups regarding service requests."; for Account Notification: "Appointment confirmations and reminders.", "Billing and payment-related notifications.", "Registration and administrative updates."; for Marketing: "Announcements about available services or specials.", "Promotional offers on eligible services.")
  - conditionText: One clean sentence matching the industry (e.g. "Consent is not a condition of employment or receiving services." or "Consent to receive SMS messages is not a condition of receiving care or services.")
- sampleMessages: An array of 3 carrier-verified, natural SMS sample messages matching the TOP selectedUseCases for this brand (ordered cleanly: e.g. Account Notification, Customer Care, Marketing, or matching selectedUseCases).
  Follow this EXACT verified, approved 10DLC style (no emojis, no spammy ALL CAPS, no fake discount percentages):
  - Start with a polite role-appropriate greeting: "Hi [Patient Name]," for Healthcare/Dental/Chiropractic/Wellness, "Hi [Candidate Name]," for Staffing/Recruiting, or "Hi [Customer Name]," / "Hi [Client Name]," for other industries.
  - Mention the exact brand/company name naturally in the first sentence.
  - Write 2-3 short, professional, clear sentences specific to the brand's actual services.
  - Always include the exact website URL ("Visit <website>...") when available.
  - Include the exact phone number ("or call <phone>") — MANDATORY in "Customer Care", and strongly recommended in "Marketing" / other messages too.
  - Always end cleanly with: "Reply STOP to opt out."
  Verified approved examples for tone & structure ONLY (replace with THIS company's real info):
  - Account Notification: "Hi [Patient Name], discover the wellness services offered by Brady Chiropractic Group PC! Visit https://bradychirogroup.com to learn about our chiropractic and wellness services. Reply STOP to opt out."
  - Customer Care: "Hi [Patient Name], thank you for contacting Brady Chiropractic Group PC. We're happy to assist with your chiropractic service inquiries and appointment scheduling. Visit https://bradychirogroup.com or call +19702428162 for assistance. Reply STOP to opt out."
  - Marketing: "Hi [Patient Name], this is Brady Chiropractic Group PC. This is a reminder of your upcoming appointment. For more information, visit https://bradychirogroup.com or call +19702428162. Reply STOP to opt out."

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
  "privacyPolicyContent": {
    "informationWeCollect": "Tailored 1-sentence paragraph describing what personal info this SPECIFIC company collects based on its industry & services (e.g. patient/appointment info for Healthcare, application/employment info for Staffing, order/service info for Home Services), mentioning website, forms, phone calls, SMS, or in-person interactions.",
    "howWeUseBullets": ["5 to 6 concise bullets matching THIS company's real services and selectedUseCases (do NOT use staffing/job wording unless it is a Staffing company!). Always include a final bullet: 'Maintain our records, improve our services, and comply with applicable laws.'"],
    "smsCommunications": "1-2 sentences listing the EXACT selectedUseCases that opted-in users may receive, plus 'Message frequency varies based on your interactions with us. Message and data rates may apply. Reply STOP to opt out at any time or HELP for assistance.'",
    "consentText": "1-2 sentences tailored to the industry stating consent is voluntary and not a condition of receiving care/services/employment, and users may withdraw consent by replying STOP."
  },
  "sampleMessages": [
    { "title": "Account Notification", "message": "" },
    { "title": "Customer Care", "message": "" },
    { "title": "Marketing", "message": "" }
  ]
}`;

function buildTextOnlyPrompt(
  companyInfo: {
    legalCompany?: string;
    dba?: string;
    website?: string;
    businessAddress?: string;
    phoneNumber?: string;
    email?: string;
    businessIndustry?: string;
    selectedUseCases?: BusinessUseCase[];
  },
  websiteSummary?: string | null
): string {
  const websiteContextBlock = websiteSummary
    ? `\nLive Website Research (fetched directly from ${companyInfo.website || "the company website"} — prioritize these REAL services, terminology, and audience over guesses):\n"""\n${websiteSummary}\n"""\n`
    : "";

  const userPickedUseCases =
    companyInfo.selectedUseCases && companyInfo.selectedUseCases.length > 0
      ? companyInfo.selectedUseCases
      : null;

  const useCaseInstruction = userPickedUseCases
    ? `\nIMPORTANT — USER MANUALLY SELECTED THESE EXACT BUSINESS USE-CASES:\n${userPickedUseCases.map((u) => `- "${u}"`).join("\n")}\nYou MUST keep "selectedUseCases" as this EXACT list (do NOT add or remove any), tailor "useCaseDescription", "optInWorkflow", and "optInForm" specifically to them, and generate EXACTLY ${userPickedUseCases.length} "sampleMessages" — ONE message per selected use-case using the EXACT use-case name as each message's "title".\n`
    : "";

  return `You are an expert A2P 10DLC compliance copywriter.
Based on the company details${websiteSummary ? " AND live website content" : ""} below, select the applicable Business Use-cases strictly from the allowed list, then generate tailored, carrier-compliant 10DLC campaign details, Opt-In Consent Form content, and SMS sample messages.

Company Details:
- Legal Company: ${companyInfo.legalCompany || ""}
- DBA / Brand: ${companyInfo.dba || companyInfo.legalCompany || "the business"}
- Website: ${companyInfo.website || ""}
- Industry: ${companyInfo.businessIndustry || "Infer from company name & website"}
- Address: ${companyInfo.businessAddress || ""}
- Phone: ${companyInfo.phoneNumber || ""}
- Email: ${companyInfo.email || ""}
${websiteContextBlock}${useCaseInstruction}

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
  "optInWorkflow": "Clear 2-3 sentence carrier-verified opt-in workflow / CTA modeled on approved SMS Consent & Opt-In Authorization forms: express consent via checkbox or signed form (with explicit Agree / Do Not Wish to Receive options), Privacy Policy & Terms links, 'message frequency may vary depending on your interactions and preferences', 'message and data rates may apply', 'reply HELP for assistance or STOP at any time to opt out', industry-appropriate non-condition of service/employment, and 'we do not sell, rent, or share mobile numbers or SMS consent with third parties or affiliates for marketing purposes.'",
  "optInForm": {
    "purposePhrase": "Short phrase matching the brand's industry and selected use-cases (e.g. 'Customer Care, Account Notifications, and Marketing purposes')",
    "bullets": ["6 to 8 concise, specific, industry-tailored SMS message categories covering each selected use-case (mirroring approved 10DLC Opt-In Authorization bullets: inquiries & scheduling, confirmations & reminders, billing/admin updates, service/promotional announcements)"],
    "conditionText": "One sentence matching the industry (e.g. 'Consent is not a condition of employment or receiving services.' or 'Consent is not a condition of receiving medical care or services.')"
  },
  "privacyPolicyContent": {
    "informationWeCollect": "Tailored 1-sentence paragraph describing what info THIS company collects based on its live website & industry (e.g. patient/appointment info for Healthcare, order/service details for Retail/Services, application info for Staffing), mentioning website, forms, phone calls, SMS, or in-person interactions.",
    "howWeUseBullets": ["5 to 6 concise bullets tailored to THIS company's REAL website services and selectedUseCases (never include job/interview wording for non-staffing companies!). End with: 'Maintain our records, improve our services, and comply with applicable laws.'"],
    "smsCommunications": "Tailored paragraph stating opted-in users may receive messages for the EXACT selectedUseCases, plus 'Message frequency varies based on your interactions with us. Message and data rates may apply. Reply STOP to opt out at any time or HELP for assistance.'",
    "consentText": "1-2 sentences stating SMS consent is voluntary and not a condition of receiving the company's specific services (or employment if Staffing), and users can withdraw consent at any time by replying STOP."
  },
  "sampleMessages": [
    { "title": "Matching selected use-case #1", "message": "Follow verified 10DLC style: start with 'Hi [Patient/Customer/Client/Candidate Name],' tailored to industry, mention '${companyInfo.dba || companyInfo.legalCompany || "the business"}', describe their actual service naturally, include 'Visit ${companyInfo.website || ""}', and end with 'Reply STOP to opt out.' No emojis or spammy promos." },
    { "title": "Customer Care", "message": "Follow verified 10DLC style: start with 'Hi [Patient/Customer/Client/Candidate Name], thank you for contacting ${companyInfo.dba || companyInfo.legalCompany || "the business"}. We\\'re happy to assist with your <industry-specific> inquiries and appointment scheduling. Visit ${companyInfo.website || ""} or call ${companyInfo.phoneNumber || ""} for assistance. Reply STOP to opt out.' (BOTH phone number and website URL are MANDATORY.)" },
    { "title": "Matching selected use-case #3", "message": "Follow verified 10DLC style: start with 'Hi [Patient/Customer/Client/Candidate Name], this is ${companyInfo.dba || companyInfo.legalCompany || "the business"}.' Write a clean, compliant reminder/update/info sentence tailored to their industry, include 'For more information, visit ${companyInfo.website || ""}${companyInfo.phoneNumber ? ` or call ${companyInfo.phoneNumber}` : ""}. Reply STOP to opt out.'" }
  ]
}

Sample message verified reference style (match this exact clean, professional tone & length — adapt to THIS company's real industry, brand name, website, and phone):
- Account Notification: "Hi [Patient Name], discover the wellness services offered by Brady Chiropractic Group PC! Visit https://bradychirogroup.com to learn about our chiropractic and wellness services. Reply STOP to opt out."
- Customer Care: "Hi [Patient Name], thank you for contacting Brady Chiropractic Group PC. We're happy to assist with your chiropractic service inquiries and appointment scheduling. Visit https://bradychirogroup.com or call +19702428162 for assistance. Reply STOP to opt out."
- Marketing: "Hi [Patient Name], this is Brady Chiropractic Group PC. This is a reminder of your upcoming appointment. For more information, visit https://bradychirogroup.com or call +19702428162. Reply STOP to opt out."`;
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

function sanitizePrivacyPolicyContent(
  raw: unknown
): ExtractedPrivacyPolicyContent | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const informationWeCollect =
    typeof obj.informationWeCollect === "string"
      ? obj.informationWeCollect.trim()
      : "";
  const smsCommunications =
    typeof obj.smsCommunications === "string"
      ? obj.smsCommunications.trim()
      : "";
  const consentText =
    typeof obj.consentText === "string" ? obj.consentText.trim() : "";
  const howWeUseBullets = Array.isArray(obj.howWeUseBullets)
    ? obj.howWeUseBullets
        .map((b) => (typeof b === "string" ? b.trim() : ""))
        .filter(Boolean)
    : [];
  if (
    !informationWeCollect &&
    howWeUseBullets.length === 0 &&
    !smsCommunications &&
    !consentText
  ) {
    return undefined;
  }
  return {
    informationWeCollect,
    howWeUseBullets,
    smsCommunications,
    consentText,
  };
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
        selectedUseCases?: BusinessUseCase[];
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

    // Automatically research the company's live website for text-only generation
    // (also used as Step 2 after screenshot OCR/vision extraction).
    const websiteResearch =
      !imageBase64 && companyInfo?.website
        ? await fetchWebsiteSummary(companyInfo.website)
        : null;
    const websiteSummary = websiteResearch?.summary || null;
    const websiteAnalyzed = Boolean(websiteSummary);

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
        : buildTextOnlyPrompt(companyInfo || {}, websiteSummary);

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
            privacyPolicyContent: sanitizePrivacyPolicyContent(
              parsed.privacyPolicyContent
            ),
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
            websiteAnalyzed,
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
        : buildTextOnlyPrompt(companyInfo || {}, websiteSummary);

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
            privacyPolicyContent: sanitizePrivacyPolicyContent(
              parsed.privacyPolicyContent
            ),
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
            websiteAnalyzed,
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
        : buildTextOnlyPrompt(companyInfo || {}, websiteSummary);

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
            privacyPolicyContent: sanitizePrivacyPolicyContent(
              parsed.privacyPolicyContent
            ),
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
            websiteAnalyzed,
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
      parts.push({ text: buildTextOnlyPrompt(companyInfo, websiteSummary) });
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
            privacyPolicyContent: sanitizePrivacyPolicyContent(
              parsed.privacyPolicyContent
            ),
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
            websiteAnalyzed,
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
