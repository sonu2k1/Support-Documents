import React from "react";
import { CompanyInfo, getConsentTemplateConfig } from "../types/document";

interface DocProps {
  info: CompanyInfo;
  highlight: boolean;
}

export const ConsentFormDoc: React.FC<DocProps> = ({ info, highlight }) => {
  const brand = info.dba.trim() || info.legalCompany || "[Brand / Legal Company]";
  const privacyUrl = info.privacyPolicyUrl || `${info.website}/privacy-policy`;
  const termsUrl = info.termsUrl || `${info.website}/terms-and-conditions`;
  const tpl = getConsentTemplateConfig(info.consentTemplate);
  const defaultBulletsTemp1 = [
    "Customer support communications",
    "Application updates",
    "Interview scheduling",
    "Appointment reminders",
    "Employment onboarding assistance",
    "Account notifications",
    "Follow-up communications",
  ];
  const defaultBulletsTemp2 = [
    "Customer support communications",
    "Job application status and application-related updates",
    "Interview scheduling and interview reminders",
    "Appointment reminders",
    "Employment onboarding and documentation assistance",
    "Account notifications",
    "Follow-up communications related to your inquiry or application",
  ];
  const activePurpose = info.optInForm?.purposePhrase?.trim() || "Customer Care purposes";
  const activeCondition =
    info.optInForm?.conditionText?.trim() || "Consent is not a condition of employment.";
  const activeBulletsTemp1 =
    info.optInForm?.bullets && info.optInForm.bullets.length > 0
      ? info.optInForm.bullets
      : defaultBulletsTemp1;
  const activeBulletsTemp2 =
    info.optInForm?.bullets && info.optInForm.bullets.length > 0
      ? info.optInForm.bullets
      : defaultBulletsTemp2;

  const defaultBulletsTemp3 = [
    "Responses to service inquiries and customer questions.",
    "Appointment or interview scheduling, rescheduling, reminders, and confirmations.",
    "Status updates and follow-ups regarding your requests.",
    "Service, placement, or assignment notifications.",
    "Onboarding and administrative instructions.",
    "Account notifications and customer care support.",
  ];
  const activeBulletsTemp3 =
    info.optInForm?.bullets && info.optInForm.bullets.length > 0
      ? info.optInForm.bullets
      : defaultBulletsTemp3;

  const mark = (val: string, fallback: string = "") => {
    const text = val || fallback;
    if (!highlight) return text;
    return (
      <mark className="bg-amber-100 text-amber-950 px-1 py-0.5 rounded font-medium border border-amber-300">
        {text}
      </mark>
    );
  };

  if (tpl.id === "temp3") {
    return (
      <div className="space-y-6">
        <div className="doc-page max-w-[820px] mx-auto px-10 py-9 sm:px-14 sm:py-11 bg-white text-slate-900 font-sans text-[12.5px] leading-relaxed select-text shadow-md border border-slate-200 relative">
          {/* Header */}
          <div className="text-center mb-5">
            <h1 className="text-[19px] font-extrabold text-[#1E3A5F] tracking-tight uppercase">
              SMS CONSENT &amp; CUSTOMER CARE OPT-IN AUTHORIZATION
            </h1>
            <p className="text-[13px] text-slate-600 font-medium mt-1">
              {mark(brand)}
            </p>
          </div>

          {/* 2-Column Bordered Business Info Table */}
          <div className="border border-slate-300 bg-[#F1F5F9] rounded-sm overflow-hidden mb-5 text-[12px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 border-b border-slate-300">
              <div className="px-3.5 py-2">
                <span className="font-bold text-slate-900">Legal company: </span>
                <span className="text-slate-800">{mark(info.legalCompany, "[Legal Company]")}</span>
              </div>
              <div className="px-3.5 py-2">
                <span className="font-bold text-slate-900">DBA / Brand: </span>
                <span className="text-slate-800">{mark(brand)}</span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 border-b border-slate-300">
              <div className="px-3.5 py-2 break-all">
                <span className="font-bold text-slate-900">Website: </span>
                <a
                  href={info.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#1155cc] underline hover:text-blue-800"
                >
                  {mark(info.website, "[Website URL]")}
                </a>
              </div>
              <div className="px-3.5 py-2">
                <span className="font-bold text-slate-900">Business phone: </span>
                <span className="text-slate-800">{mark(info.phoneNumber, "[Phone Number]")}</span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-300">
              <div className="px-3.5 py-2">
                <span className="font-bold text-slate-900">Business address: </span>
                <span className="text-slate-800">{mark(info.businessAddress, "[Business Address]")}</span>
              </div>
              <div className="px-3.5 py-2">
                {info.email ? (
                  <>
                    <span className="font-bold text-slate-900">Email: </span>
                    <span className="text-slate-800">{mark(info.email)}</span>
                  </>
                ) : (
                  <span className="text-transparent select-none">&nbsp;</span>
                )}
              </div>
            </div>
            {info.customFields && info.customFields.length > 0 && (
              <div className="border-t border-slate-300 px-3.5 py-2 flex flex-wrap gap-x-6 gap-y-1">
                {info.customFields.map((field) => (
                  <div key={field.id}>
                    <span className="font-bold text-slate-900">{field.label}: </span>
                    <span className="text-slate-800">{mark(field.value)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SMS Consent */}
          <h3 className="text-[14px] font-bold text-[#1E3A5F] mb-1.5">
            SMS Consent
          </h3>
          <p className="text-slate-800 mb-2">
            By providing your mobile phone number and selecting the YES checkbox below, you expressly agree to receive recurring SMS/text messages from {mark(brand)} regarding {activePurpose}. You may receive messages about the following:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-800 mb-2.5">
            {activeBulletsTemp3.map((b, idx) => (
              <li key={idx}>{b}</li>
            ))}
          </ul>
          <p className="text-slate-800 mb-4">
            Message frequency varies based on your interactions and related activities. Message and data rates may apply. Reply <strong>STOP</strong> at any time to opt out or <strong>HELP</strong> for assistance. {activeCondition}
          </p>

          {/* Your SMS Consent Choice */}
          <h3 className="text-[14px] font-bold text-[#1E3A5F] mb-2">
            Your SMS Consent Choice
          </h3>
          <div className="border border-slate-300 bg-[#F1F5F9] rounded-sm mb-5 divide-y divide-slate-300 text-[12px]">
            <div className="px-3.5 py-2.5 flex items-start gap-2.5">
              <span className="w-3.5 h-3.5 border-[1.5px] border-slate-800 bg-white inline-block flex-shrink-0 mt-0.5 rounded-[2px]" />
              <p className="text-slate-800">
                <strong>YES —</strong> I agree to receive recurring SMS/text messages from {mark(brand)} about the message categories listed above. I understand that message frequency varies, message and data rates may apply, and I can reply STOP to opt out or HELP for assistance.
              </p>
            </div>
            <div className="px-3.5 py-2.5 flex items-start gap-2.5">
              <span className="w-3.5 h-3.5 border-[1.5px] border-slate-800 bg-white inline-block flex-shrink-0 mt-0.5 rounded-[2px]" />
              <p className="text-slate-800">
                <strong>NO —</strong> I do not agree to receive SMS/text messages. I understand that I may still contact {mark(brand)} through other available channels.
              </p>
            </div>
          </div>

          {/* Customer Information */}
          <h3 className="text-[14px] font-bold text-[#1E3A5F] mb-2.5">
            Customer Information
          </h3>
          <div className="space-y-3.5 mb-5 text-[12px]">
            {[
              "Customer name:",
              "Mobile phone number:",
              "Email address:",
              "Customer signature:",
              "Date:",
            ].map((label) => (
              <div key={label} className="flex items-end gap-4">
                <span className="font-bold text-slate-900 w-40 flex-shrink-0">{label}</span>
                <div className="flex-1 border-b border-slate-400 h-3.5" />
              </div>
            ))}
          </div>

          {/* SMS Program Disclosures */}
          <h3 className="text-[14px] font-bold text-[#1E3A5F] mb-1">
            SMS Program Disclosures
          </h3>
          <p className="text-slate-800 text-[12px] mb-4">
            Reply <strong>STOP</strong> to opt out at any time. Reply <strong>HELP</strong> for assistance. Message and data rates may apply; message frequency varies. {mark(brand)} does not share mobile numbers or SMS consent with third parties or affiliates for their own marketing or promotional purposes.
          </p>

          {/* Privacy Policy & Terms */}
          <h3 className="text-[14px] font-bold text-[#1E3A5F] mb-1">
            Privacy Policy &amp; Terms
          </h3>
          <div className="space-y-0.5 mb-3.5 text-slate-800 text-[12px]">
            <div>
              <span className="font-semibold">Privacy Policy: </span>
              <a
                href={privacyUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#1155cc] underline break-all"
              >
                View Privacy Policy ({mark(privacyUrl)})
              </a>
            </div>
            <div>
              <span className="font-semibold">Terms &amp; Conditions: </span>
              <a
                href={termsUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#1155cc] underline break-all"
              >
                View Terms &amp; Conditions ({mark(termsUrl)})
              </a>
            </div>
          </div>

          {/* Voluntary Consent Compliance Footer */}
          <p className="text-[10.5px] text-slate-500 leading-snug pt-2 border-t border-slate-200">
            Please retain a copy of this authorization for your records. The YES checkbox must be selected voluntarily by the customer and must not be pre-checked. Do not submit consent on behalf of a customer.
          </p>
        </div>
      </div>
    );
  }

  if (tpl.id === "temp2") {
    return (
      <div className="space-y-6">
        <div className="doc-page max-w-[820px] mx-auto px-10 py-10 sm:px-14 sm:py-12 bg-white text-slate-900 font-sans text-[13px] leading-relaxed select-text shadow-md border border-slate-200 relative">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-[19px] font-bold text-[#1B365D] tracking-tight uppercase">
              SMS CONSENT &amp; CUSTOMER CARE OPT-IN AUTHORIZATION
            </h1>
            <p className="text-[13px] text-slate-600 font-medium mt-1">
              {mark(brand)}
            </p>
          </div>

          {/* Company Details */}
          <div className="space-y-1 mb-5 text-slate-800">
            <div>
              <span className="font-bold">Legal company: </span>
              {mark(info.legalCompany, "[Legal Company]")}
            </div>
            <div>
              <span className="font-bold">Website: </span>
              <a
                href={info.website}
                target="_blank"
                rel="noreferrer"
                className="text-[#1155cc] underline hover:text-blue-800"
              >
                {mark(info.website, "[Website URL]")}
              </a>
            </div>
            <div>
              <span className="font-bold">Business address: </span>
              {mark(info.businessAddress, "[Business Address]")}
            </div>
            {info.customFields?.map((field) => (
              <div key={field.id}>
                <span className="font-bold">{field.label}: </span>
                {mark(field.value)}
              </div>
            ))}
          </div>

          {/* SMS Consent */}
          <h3 className="text-[14.5px] font-bold text-[#1B365D] mb-1.5">
            SMS Consent
          </h3>
          <p className="text-slate-800 mb-2">
            By providing your mobile phone number and checking the consent option below, you agree to receive SMS/text messages from {mark(brand)} at the number you provide for {activePurpose}. Messages may include:
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-800 mb-2.5">
            {activeBulletsTemp2.map((b, idx) => (
              <li key={idx}>{b}</li>
            ))}
          </ul>
          <p className="text-slate-800 mb-4">
            Message frequency may vary. Message and data rates may apply. {activeCondition}
          </p>

          {/* SMS Program Disclosures */}
          <h3 className="text-[14.5px] font-bold text-[#1B365D] mb-1.5">
            SMS Program Disclosures
          </h3>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-800 mb-4">
            <li>Reply <strong>STOP</strong> at any time to opt out of SMS messages.</li>
            <li>Reply <strong>HELP</strong> for assistance.</li>
            <li>Message and data rates may apply; message frequency varies.</li>
            <li>{mark(brand)} does not share mobile numbers or SMS consent with third parties or affiliates for their own marketing or promotional purposes.</li>
          </ul>

          {/* Privacy Policy & Terms */}
          <h3 className="text-[14.5px] font-bold text-[#1B365D] mb-1.5">
            Privacy Policy &amp; Terms
          </h3>
          <div className="space-y-0.5 mb-5 text-slate-700 text-[12.5px]">
            <div>
              <span className="font-semibold">Privacy Policy: </span>
              <a
                href={privacyUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#1155cc] underline break-all"
              >
                {mark(privacyUrl)}
              </a>
            </div>
            <div>
              <span className="font-semibold">Terms &amp; Conditions: </span>
              <a
                href={termsUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#1155cc] underline break-all"
              >
                {mark(termsUrl)}
              </a>
            </div>
          </div>

          {/* YES / NO Opt-In Box */}
          <div className="border border-slate-300 bg-slate-50/70 rounded-sm mb-6 divide-y divide-slate-300 text-[12.5px]">
            <div className="p-3 flex items-start gap-2.5">
              <span className="w-3.5 h-3.5 border border-slate-700 bg-white inline-block flex-shrink-0 mt-0.5" />
              <p className="text-slate-800">
                <strong>YES — I agree</strong> to receive SMS/text messages from {mark(brand)} about the message categories described in this form. I understand that message frequency may vary, message and data rates may apply, and I can reply STOP to opt out or HELP for assistance.
              </p>
            </div>
            <div className="p-3 flex items-start gap-2.5">
              <span className="w-3.5 h-3.5 border border-slate-700 bg-white inline-block flex-shrink-0 mt-0.5" />
              <p className="text-slate-800">
                <strong>NO — I do not agree</strong> to receive SMS/text messages. I understand that I may still contact {mark(brand)} through other available channels.
              </p>
            </div>
          </div>

          {/* Customer Information */}
          <h3 className="text-[14.5px] font-bold text-[#1B365D] mb-3">
            Customer Information
          </h3>
          <div className="space-y-4 mb-5 text-[12.5px]">
            {[
              "Customer Name:",
              "Mobile Phone Number:",
              "Email Address:",
              "Customer Signature:",
              "Date:",
            ].map((label) => (
              <div key={label} className="flex items-end gap-4">
                <span className="text-slate-700 w-40 flex-shrink-0">{label}</span>
                <div className="flex-1 border-b border-slate-400 h-4" />
              </div>
            ))}
          </div>

          {/* Footer Note */}
          <p className="text-[11px] text-slate-500 pt-1">
            Please retain a copy of this authorization for your records. Only select YES if you wish to receive the SMS message categories listed above.
          </p>
        </div>
      </div>
    );
  }

  // Temp 1: Original 2-page Consent Form
  return (
    <div className="space-y-8">
      {/* PAGE 1 */}
      <div className="doc-page max-w-[820px] mx-auto p-12 sm:p-16 bg-white text-black font-serif text-[15px] leading-relaxed select-text shadow-md border border-slate-200 min-h-[1050px] relative">
        <div className="text-[10px] text-slate-400 absolute top-4 right-8 font-mono">Page 1 of 2</div>

        {/* Title in matching #366091 */}
        <h1 className="text-[23px] font-bold text-[#366091] mb-1 leading-snug">
          SMS Consent – Customer Care Opt-In Authorization
        </h1>
        <h2 className="text-[17px] font-bold text-slate-800 mb-6">
          {mark(brand)}
        </h2>

        {/* Legal Info */}
        <div className="space-y-1.5 mb-6 text-black">
          <div><span className="font-bold">Legal Company: </span>{mark(info.legalCompany, "[Legal Company]")}</div>
          <div>
            <span className="font-bold">Website: </span>
            <a href={info.website} target="_blank" rel="noreferrer" className="text-[#1155cc] underline hover:text-blue-800">
              {mark(info.website, "[Website URL]")}
            </a>
          </div>
          <div><span className="font-bold">Business Address: </span>{mark(info.businessAddress, "[Business Address]")}</div>
          {info.customFields?.map((field) => (
            <div key={field.id}>
              <span className="font-bold">{field.label}: </span>
              {mark(field.value)}
            </div>
          ))}
        </div>

        {/* Intro */}
        <p className="text-black mb-4 leading-normal">
          By providing your phone number and signing this form, you expressly consent to receive SMS/text messages from {mark(brand)} for {activePurpose}. You may receive:
        </p>

        {/* Bullets */}
        <ul className="list-disc pl-6 space-y-1.5 text-black mb-8">
          {activeBulletsTemp1.map((b, idx) => (
            <li key={idx}>{b}</li>
          ))}
        </ul>

        {/* SMS Disclosure in matching #4F81BD */}
        <h3 className="text-[17px] font-bold text-[#4F81BD] mb-3">
          SMS Disclosure
        </h3>
        <ul className="list-disc pl-6 space-y-1.5 text-black mb-8">
          <li>Message and data rates may apply.</li>
          <li>Message frequency may vary.</li>
          <li>Reply HELP for assistance.</li>
          <li>Reply STOP at any time to opt out.</li>
          <li>{activeCondition}</li>
          <li>We do not share mobile numbers with third parties for marketing.</li>
        </ul>

        {/* Privacy Policy Link */}
        <div className="pt-2 text-black">
          <span className="font-bold">Privacy Policy: </span>
          <a href={privacyUrl} target="_blank" rel="noreferrer" className="text-[#1155cc] underline break-all">
            {mark(privacyUrl)}
          </a>
        </div>
      </div>

      {/* PAGE 2 */}
      <div className="doc-page max-w-[820px] mx-auto p-12 sm:p-16 bg-white text-black font-serif text-[15px] leading-relaxed select-text shadow-md border border-slate-200 min-h-[700px] relative">
        <div className="text-[10px] text-slate-400 absolute top-4 right-8 font-mono">Page 2 of 2</div>

        {/* Terms Link */}
        <div className="mb-8 text-black">
          <span className="font-bold">Terms & Conditions: </span>
          <a href={termsUrl} target="_blank" rel="noreferrer" className="text-[#1155cc] underline break-all">
            {mark(termsUrl)}
          </a>
        </div>

        {/* Checkbox Options */}
        <div className="space-y-4 mb-10 pl-1">
          <label className="flex items-center gap-3 text-black font-medium cursor-pointer">
            <span className="w-5 h-5 border-2 border-slate-600 rounded flex items-center justify-center"></span>
            <span>I have read and accept.</span>
          </label>
          <label className="flex items-center gap-3 text-black font-medium cursor-pointer">
            <span className="w-5 h-5 border-2 border-slate-600 rounded flex items-center justify-center"></span>
            <span>I have read and decline.</span>
          </label>
        </div>

        {/* Signature Fields */}
        <div className="space-y-6 pt-4 max-w-lg">
          <div className="flex items-baseline justify-between border-b border-slate-400 pb-1">
            <span className="font-bold text-black text-sm w-44">Customer Name:</span>
            <div className="flex-1"></div>
          </div>

          <div className="flex items-baseline justify-between border-b border-slate-400 pb-1">
            <span className="font-bold text-black text-sm w-44">Best Phone Number:</span>
            <div className="flex-1"></div>
          </div>

          <div className="flex items-baseline justify-between border-b border-slate-400 pb-1">
            <span className="font-bold text-black text-sm w-44">Email Address:</span>
            <div className="flex-1"></div>
          </div>

          <div className="flex items-baseline justify-between border-b border-slate-400 pb-1">
            <span className="font-bold text-black text-sm w-44">Customer Signature:</span>
            <div className="flex-1"></div>
          </div>

          <div className="flex items-baseline justify-between border-b border-slate-400 pb-1">
            <span className="font-bold text-black text-sm w-44">Today&apos;s Date:</span>
            <div className="flex-1"></div>
          </div>
        </div>
      </div>
    </div>
  );
};
