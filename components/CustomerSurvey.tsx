"use client";

import React from "react";
import { useParams } from "next/navigation";

type Question = { key: string; text: string };
type Survey = {
  brand_name?: string; customer_first_name?: string | null; booking_ref?: string | null; trip_date?: number | null;
  pickup_address?: string | null; drop_address?: string | null; vehicle_type?: string | null; questions: Question[];
  completed?: boolean; expired?: boolean; contact?: { phone: string; whatsapp: string | null; email: string; website: string };
};
type ApiError = { status?: number; response?: { body?: { error_code?: string; error_description?: string; message?: string } } };

const API_ROOT = process.env.NEXT_PUBLIC_API_ROOT || "";
async function call(token: string, body?: unknown) {
  const res = await fetch(`${API_ROOT}customer-survey/public/${encodeURIComponent(token)}`, body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : { cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, response: { body: json } };
  return json;
}

// Copy of tipopride/tiptopnextjs src/pages/survey/[token].tsx, for wheelchair bookings (the brands are
// never mixed). Customer Experience Survey — opened from the "How was your ride?" email sent 2 hours after a
// completed trip. No login: the link's token is the key. Data: GET / POST customer-survey/public/:token.
// Low scores, an NPS of 0–6 or a comment open a Feedback ticket in Nexus for staff to follow up.

const SCALE = [
  { v: 1, label: "Strongly disagree" },
  { v: 2, label: "Disagree" },
  { v: 3, label: "Neutral" },
  { v: 4, label: "Agree" },
  { v: 5, label: "Strongly agree" },
];
const errorMessage = (e: ApiError) => e?.response?.body?.error_description || e?.response?.body?.message || "Something went wrong. Please try again, or call us.";
const fmtDate = (ms?: number) =>
  ms ? new Date(ms).toLocaleString("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";

export default function CustomerSurvey() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token ?? "");
  const [survey, setSurvey] = React.useState<Survey | null>(null);
  const [loadError, setLoadError] = React.useState("");
  const [answers, setAnswers] = React.useState<Record<string, number | null | undefined>>({});
  const [nps, setNps] = React.useState<number | null>(null);
  const [comment, setComment] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    if (!token) return;
    call(token)
      .then((res: { data?: Survey }) => setSurvey(res?.data ?? null))
      .catch((e: ApiError) => setLoadError(e?.status === 404 ? "We couldn't find this survey. Please check the link in your email." : errorMessage(e)));
  }, [token]);

  const missing = (survey?.questions ?? []).filter((q: Question) => answers[q.key] === undefined);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (missing.length) return setError(`Please answer every statement (${missing.length} left). Choose N/A if it doesn't apply.`);
    if (nps === null) return setError("Please tell us how likely you are to recommend us (0–10).");
    setBusy(true);
    try {
      await call(token, { answers, nps, comment });
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (caught) {
      const err = caught as ApiError;
      if (err?.response?.body?.error_code === "ALREADY_SUBMITTED") setDone(true);
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const brandName = survey?.brand_name || "Accessible Wheelchair Transport Sydney";
  const card = "rounded-[16px] border-[1px] border-solid border-slate-200 bg-white p-[20px] shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:p-[28px]";

  return (
    <>
      <main className="min-h-screen bg-[#f4f8f4] px-[16px] py-[24px] sm:py-[40px]">
        <div className="mx-auto w-full max-w-[760px]">
          <div className="mb-[20px] flex items-center gap-[12px]">
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-wide text-[#2e9e3e]">Customer Experience Survey</div>
              <h1 className="m-0 text-[22px] font-bold text-[#0d2a5c] sm:text-[26px]">How was your ride?</h1>
            </div>
          </div>

          {loadError ? (
            <div className={card}><p className="m-0 text-[15px] text-slate-700">{loadError}</p></div>
          ) : !survey ? (
            <div className={card}><p className="m-0 text-[15px] text-slate-500">Loading…</p></div>
          ) : done || survey.completed ? (
            <div className={card}>
              <h2 className="m-0 mb-[8px] text-[20px] font-bold text-[#2e9e3e]">Thank you for your feedback!</h2>
              <p className="m-0 mb-[8px] text-[15px] text-slate-700">Your answers help us recognise our drivers and improve our service for every customer.</p>
              <p className="m-0 text-[15px] text-slate-700">If something needs our attention, our Customer Experience Team will be in touch. We look forward to serving you again.</p>
            </div>
          ) : survey.expired ? (
            <div className={card}><p className="m-0 text-[15px] text-slate-700">This survey link has expired. If you would like to tell us about your trip, please contact us on {survey.contact?.phone} or {survey.contact?.email}.</p></div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-[16px]">
              <div className={card}>
                <p className="m-0 mb-[10px] text-[15px] text-slate-700">
                  {survey.customer_first_name ? `Hi ${survey.customer_first_name}, thank` : "Thank"} you for travelling with {brandName}! Your feedback helps us improve our service, safety and customer experience. It takes about 1–2 minutes.
                </p>
                <div className="grid gap-x-[24px] gap-y-[4px] rounded-[12px] bg-[#f1f8f1] p-[14px] text-[14px] text-slate-700 sm:grid-cols-2">
                  {survey.booking_ref && <div><b>Booking:</b> {survey.booking_ref}</div>}
                  {survey.trip_date && <div><b>Trip date:</b> {fmtDate(survey.trip_date)}</div>}
                  {survey.pickup_address && <div className="sm:col-span-2"><b>Pickup:</b> {survey.pickup_address}</div>}
                  {survey.drop_address && <div className="sm:col-span-2"><b>Destination:</b> {survey.drop_address}</div>}
                  {survey.vehicle_type && <div><b>Vehicle:</b> {survey.vehicle_type}</div>}
                </div>
              </div>

              <div className={card}>
                <h2 className="m-0 mb-[4px] text-[18px] font-bold text-[#0d2a5c]">Your experience</h2>
                <p className="m-0 mb-[14px] text-[14px] text-slate-500">How strongly do you agree or disagree with each statement?</p>
                <div className="flex flex-col gap-[14px]">
                  {survey.questions.map((q: Question, i: number) => {
                    const val = answers[q.key];
                    return (
                      <fieldset key={q.key} className="m-0 border-0 p-0">
                        <legend className="mb-[8px] text-[15px] font-medium text-slate-800">{i + 1}. {q.text}</legend>
                        <div className="grid grid-cols-3 gap-[6px] sm:grid-cols-6">
                          {[...SCALE, { v: null as number | null, label: "N/A" }].map((s) => {
                            const selected = val === s.v;
                            return (
                              <button
                                key={String(s.v)}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setAnswers((a) => ({ ...a, [q.key]: s.v }))}
                                className={`flex flex-col items-center rounded-[10px] border-[1px] border-solid px-[4px] py-[8px] text-center transition ${selected ? "border-[#2e9e3e] bg-[#2e9e3e] text-white" : "border-slate-200 bg-white text-slate-700 hover:border-[#2e9e3e]"}`}
                              >
                                <span className="text-[16px] font-bold leading-tight">{s.v ?? "N/A"}</span>
                                <span className={`text-[11px] leading-tight ${selected ? "text-white" : "text-slate-500"}`}>{s.v ? s.label : "Not applicable"}</span>
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
              </div>

              <div className={card}>
                <h2 className="m-0 mb-[10px] text-[16px] font-bold text-[#0d2a5c]">How likely are you to recommend {brandName} to your friends and family?</h2>
                <div className="grid grid-cols-6 gap-[6px] sm:grid-cols-11">
                  {Array.from({ length: 11 }, (_, n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={nps === n}
                      onClick={() => setNps(n)}
                      className={`rounded-[10px] border-[1px] border-solid py-[10px] text-[16px] font-bold transition ${nps === n ? "border-[#2e9e3e] bg-[#2e9e3e] text-white" : "border-slate-200 bg-white text-slate-700 hover:border-[#2e9e3e]"}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="mt-[6px] flex justify-between text-[12px] text-slate-500">
                  <span>0 – Not at all likely</span>
                  <span>10 – Extremely likely</span>
                </div>
              </div>

              <div className={card}>
                <label className="block text-[16px] font-bold text-[#0d2a5c]">
                  Do you have any additional feedback or suggestions? <span className="text-[13px] font-normal text-slate-500">(optional)</span>
                  <textarea
                    rows={4}
                    maxLength={3000}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="mt-[8px] w-full rounded-[12px] border-[1px] border-solid border-slate-200 px-[12px] py-[10px] text-[15px] font-normal text-slate-800 outline-none focus:border-[#2e9e3e]"
                  />
                </label>
              </div>

              {error && <div role="alert" className="rounded-[12px] bg-red-50 px-[14px] py-[10px] text-[14px] font-medium text-red-700">{error}</div>}

              <button type="submit" disabled={busy} className="w-full rounded-[12px] bg-[#2e9e3e] px-[20px] py-[14px] text-[17px] font-bold text-white transition hover:bg-[#25852f] disabled:opacity-60">
                {busy ? "Sending…" : "Submit Feedback"}
              </button>
              <p className="m-0 text-center text-[13px] text-slate-500">Thank you for helping us improve.</p>
            </form>
          )}

          {survey?.contact && (
            <p className="mt-[24px] text-center text-[13px] text-slate-500">
              Need assistance? {survey.contact.phone}
              {survey.contact.whatsapp ? ` · WhatsApp ${survey.contact.whatsapp}` : ""} · <a href={`mailto:${survey.contact.email}`} className="text-[#0d2a5c] underline">{survey.contact.email}</a>
            </p>
          )}
        </div>
      </main>
    </>
  );
}
