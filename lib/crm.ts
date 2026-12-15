// Website forms also go straight into the CRM dashboard (quotes become leads, applications become
// cleaner applicants). This is a best-effort copy: the Google Sheet / Form stays the main record,
// so a CRM problem never stops a customer or applicant from submitting.
type CrmForm = "quote" | "application";

function crmBase() {
  if (process.env.NEXT_PUBLIC_CRM_URL) return process.env.NEXT_PUBLIC_CRM_URL;
  const live = /^(www\.)?coreservegroup\.co\.uk$/.test(window.location.hostname);
  return live ? "https://app.coreservegroup.co.uk" : "https://staging-app.coreservegroup.co.uk";
}

export function sendToCrm(form: CrmForm, payload: URLSearchParams) {
  if (typeof window === "undefined") return;
  try {
    void fetch(`${crmBase()}/api/intake/${form}`, { method: "POST", body: payload, mode: "no-cors", keepalive: true }).catch(() => undefined);
  } catch {
    // Ignored: the sheet submission is what the visitor sees confirmed.
  }
}
