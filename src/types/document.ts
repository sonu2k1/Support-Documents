export interface SampleMessageItem {
  id: string;
  title: string;
  message: string;
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
  isLink?: boolean;
}

export type ConsentTemplateId = "temp1" | "temp2" | "temp3";

export interface ConsentTemplateConfig {
  id: ConsentTemplateId;
  name: string;
  description: string;
}

export const CONSENT_TEMPLATES: ConsentTemplateConfig[] = [
  {
    id: "temp1",
    name: "Temp 1",
    description: "Original 2-page Consent Form",
  },
  {
    id: "temp2",
    name: "Temp 2",
    description: "Single-page Opt-In Authorization",
  },
  {
    id: "temp3",
    name: "Temp 3 (Verified)",
    description: "10DLC-verified layout with info table & YES/NO box",
  },
];

export function getConsentTemplateConfig(id?: ConsentTemplateId): ConsentTemplateConfig {
  return CONSENT_TEMPLATES.find((t) => t.id === id) || CONSENT_TEMPLATES[0];
}

export const BUSINESS_USE_CASES = [
  "Two-factor Authentication",
  "Account Notification",
  "Customer Care",
  "Delivery Notification",
  "Fraud Alert",
  "Higher Education",
  "Marketing",
  "Polling and Voting",
  "Public Service Announcement",
] as const;

export type BusinessUseCase = (typeof BUSINESS_USE_CASES)[number];

export interface OptInFormContent {
  purposePhrase: string;
  bullets: string[];
  conditionText: string;
}

export interface PrivacyPolicyContent {
  informationWeCollect: string;
  howWeUseBullets: string[];
  smsCommunications: string;
  consentText: string;
}

export interface CompanyInfo {
  legalCompany: string;
  dba: string;
  website: string;
  businessAddress: string;
  phoneNumber: string;
  email: string;
  effectiveDate: string;
  privacyPolicyUrl?: string;
  termsUrl?: string;
  consentTemplate?: ConsentTemplateId;
  // AI-extracted / generated 10DLC campaign details
  businessIndustry?: string;
  selectedUseCases?: BusinessUseCase[];
  useCaseDescription?: string;
  optInWorkflow?: string;
  optInForm?: OptInFormContent;
  privacyPolicyContent?: PrivacyPolicyContent;
  // Dynamic list of sample messages (Add / Edit / Delete)
  sampleMessages: SampleMessageItem[];
  // Dynamic list of custom fields (Add / Edit / Delete)
  customFields: CustomField[];
}

export type ActiveDocType = 'privacy' | 'terms' | 'consent';

export function getDefaultSampleMessagesList(brand: string, website: string, phone?: string): SampleMessageItem[] {
  const b = brand || "Example Brand";
  const w = website || "https://www.example.com";
  const p = phone || "+15551234567";
  return [
    {
      id: "sample-1",
      title: "Account Notification",
      message: `Hi [Customer Name], discover the services offered by ${b}! Visit ${w} to learn more about our services and updates. Reply STOP to opt out.`,
    },
    {
      id: "sample-2",
      title: "Customer Care",
      message: `Hi [Customer Name], thank you for contacting ${b}. We're happy to assist with your service inquiries and appointment scheduling. Visit ${w} or call ${p} for assistance. Reply STOP to opt out.`,
    },
    {
      id: "sample-3",
      title: "Marketing",
      message: `Hi [Customer Name], this is ${b}. This is a reminder of your upcoming appointment. For more information, visit ${w} or call ${p}. Reply STOP to opt out.`,
    },
  ];
}

export const INITIAL_COMPANY_DATA: CompanyInfo = {
  legalCompany: "Example Company LLC",
  dba: "Example Brand",
  website: "https://www.example.com",
  businessAddress: "123 Main Street, Suite 100, Austin, TX 78701",
  phoneNumber: "+15551234567",
  email: "support@example.com",
  effectiveDate: "July 2026",
  privacyPolicyUrl: "https://www.example.com/privacy-policy",
  termsUrl: "https://www.example.com/terms-and-conditions",
  sampleMessages: getDefaultSampleMessagesList("Example Brand", "https://www.example.com", "+15551234567"),
  customFields: [],
};
