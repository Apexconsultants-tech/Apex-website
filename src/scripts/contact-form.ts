import { trackEvent } from "./analytics";

// contact.php sits at the site root (public/contact.php -> dist/contact.php
// -> public_html/contact.php on HostGator), so a root-relative URL always
// reaches it, whichever page the form is on.
const ENDPOINT = "/contact.php";
const HONEYPOT = "apx_hp_check";
const REQUEST_TIMEOUT_MS = 20000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELDS = ["first_name", "last_name", "email", "mobile", "destination", "message", "consent"] as const;
type Field = (typeof FIELDS)[number];

const MSG_SUCCESS = "Thanks, your enquiry has been sent. Our team will reach out shortly, usually within one business day.";
const MSG_FAILURE =
  "Sorry, we couldn't send your enquiry right now. Please try again in a few minutes, or call or WhatsApp us directly.";
const MSG_TIMEOUT =
  "This is taking too long. Please check your connection and try again, or call or WhatsApp us directly.";
const MSG_FIX = "Please fix the highlighted fields and try again.";

function encode(data: Record<string, string>) {
  return Object.entries(data)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");
}

// HostGator's bot protection sometimes answers a request with HTTP 409 and a
// tiny page instead of the real response:
//   <script>document.cookie = "humans_21909=1"; document.location.reload(true)</script>
// A browser loading a page runs that and reloads; fetch() doesn't, so we do
// the same by hand. The cookie name's number changes, so it's parsed from
// the response, and only a strict humans_<digits>=<alphanumeric> pattern is
// accepted so nothing else from the response is ever written to a cookie.
const HOST_CHALLENGE_RE = /document\.cookie\s*=\s*["'](humans_\d+)=([A-Za-z0-9]+)/;

function solveHostChallenge(body: string): boolean {
  const match = HOST_CHALLENGE_RE.exec(body);
  if (!match) return false;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${match[1]}=${match[2]}; path=/; SameSite=Lax${secure}`;
  return true;
}

// On page load, make a cheap GET to contact.php so that if the host is
// going to challenge, the cookie is already set before the visitor presses
// Send. contact.php answers a GET with a small 405 JSON, so this never
// sends anything. Runs when the browser is idle so it can't slow the page.
function primeHostCookie() {
  const run = () => {
    fetch(ENDPOINT, { method: "GET", headers: { Accept: "application/json" }, cache: "no-store" })
      .then((res) => res.text())
      .then((body) => solveHostChallenge(body))
      .catch(() => {});
  };
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  if (idle) idle(run);
  else window.setTimeout(run, 1500);
}

function setFieldError(form: HTMLFormElement, name: Field, message: string | null) {
  const errorEl = form.querySelector<HTMLElement>(`[data-error-for="${name}"]`);
  const input = form.querySelector<HTMLElement>(`#${name}`);
  if (errorEl) {
    errorEl.textContent = message ?? "";
    errorEl.classList.toggle("hidden", !message);
  }
  if (input) {
    input.classList.toggle("border-amber", Boolean(message));
    input.classList.toggle("border-line", !message);
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
}

type Tone = "success" | "error";

function showStatus(statusEl: HTMLElement | null, tone: Tone, text: string) {
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.className =
    tone === "success"
      ? "rounded-lg bg-brand-tint px-4 py-3 text-sm font-medium text-brand-deep"
      : "rounded-lg bg-amber-tint px-4 py-3 text-sm font-medium text-amber";
}

function initContactForm() {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  if (!form) return;

  const statusEl = form.querySelector<HTMLElement>("[data-form-status]");
  const submitBtn = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const submitLabel = submitBtn?.textContent?.trim() || "Submit Enquiry";
  const destinations = Array.from(
    form.querySelectorAll<HTMLOptionElement>("#destination option[value]:not([value=''])")
  ).map((o) => o.value);

  let sending = false;
  primeHostCookie();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;

    const data = new FormData(form);
    FIELDS.forEach((n) => setFieldError(form, n, null));
    if (statusEl) statusEl.className = "hidden";

    const get = (name: string) => ((data.get(name) as string | null) ?? "").trim();
    const firstName = get("first_name");
    const lastName = get("last_name");
    const email = get("email");
    const mobile = get("mobile");
    const destination = get("destination");
    const message = get("message");
    const consent = data.get("consent") !== null;
    const honeypot = get(HONEYPOT);

    const errors: [Field, string][] = [];
    const fail = (field: Field, msg: string) => errors.push([field, msg]);

    if (!firstName) fail("first_name", "Enter your first name.");
    else if (firstName.length > 100) fail("first_name", "First name is too long.");
    if (!lastName) fail("last_name", "Enter your last name.");
    else if (lastName.length > 100) fail("last_name", "Last name is too long.");
    if (!email || !EMAIL_RE.test(email)) fail("email", "Enter a valid email address.");
    else if (email.length > 255) fail("email", "Email address is too long.");
    if (!mobile || mobile.replace(/\D/g, "").length < 7) fail("mobile", "Enter a valid mobile number.");
    else if (mobile.length > 15) fail("mobile", "Mobile number is too long.");
    if (!destination) fail("destination", "Select a preferred destination.");
    else if (!destinations.includes(destination)) fail("destination", "Select a valid destination from the list.");
    if (!message || message.length < 10) fail("message", "Tell us a little more (at least 10 characters).");
    else if (message.length > 2000) fail("message", "Message is too long (max 2000 characters).");
    if (!consent) fail("consent", "Please confirm consent to be contacted.");

    if (errors.length > 0) {
      errors.forEach(([field, msg]) => setFieldError(form, field, msg));
      showStatus(statusEl, "error", MSG_FIX);
      // Bring the first problem into view: on a phone the first-name field
      // is usually scrolled off-screen by the time someone presses Send.
      form.querySelector<HTMLElement>(`#${errors[0][0]}`)?.focus();
      return;
    }

    sending = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
    }

    const body = encode({
      first_name: firstName,
      last_name: lastName,
      email,
      mobile,
      destination,
      message,
      consent: consent ? "1" : "",
      // Sent through so contact.php can apply the same check server-side.
      [HONEYPOT]: honeypot,
    });

    const post = async () => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
          body,
          signal: controller.signal,
        });
        return { res, raw: await res.text() };
      } finally {
        window.clearTimeout(timer);
      }
    };

    const parse = (raw: string): { success?: boolean; message?: string } | null => {
      try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch {
        return null;
      }
    };

    try {
      let { res, raw } = await post();
      let result = parse(raw);

      // Host bot check: set its cookie and retry exactly once. A second
      // challenge is not retried again, so this can never loop.
      if (!result && solveHostChallenge(raw)) {
        console.warn(`[contact] Host bot check (HTTP ${res.status}); cookie set, retrying once.`);
        ({ res, raw } = await post());
        result = parse(raw);
      }

      // Anything that isn't contact.php's own JSON (a 404 page, a PHP fatal
      // error, a host error page) is treated as a failure, not a crash.
      if (!result) {
        console.error(`[contact] Unexpected response from ${ENDPOINT} (HTTP ${res.status}):`, raw.slice(0, 300));
      }

      if (res.ok && result?.success === true) {
        showStatus(statusEl, "success", result.message || MSG_SUCCESS);
        trackEvent("form_submit", { form_name: "contact_enquiry" });
        form.reset();
      } else {
        if (result && !result.success) console.error(`[contact] ${ENDPOINT} returned HTTP ${res.status}:`, result.message);
        showStatus(statusEl, "error", result?.message || MSG_FAILURE);
      }
    } catch (error) {
      console.error("[contact] Failed to submit enquiry:", error);
      const timedOut = error instanceof DOMException && error.name === "AbortError";
      showStatus(statusEl, "error", timedOut ? MSG_TIMEOUT : MSG_FAILURE);
    } finally {
      sending = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitLabel;
      }
      statusEl?.focus({ preventScroll: true });
      statusEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initContactForm);
} else {
  initContactForm();
}
