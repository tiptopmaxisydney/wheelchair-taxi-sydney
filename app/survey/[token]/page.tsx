import type { Metadata } from "next";
import CustomerSurvey from "@/components/CustomerSurvey";

export const metadata: Metadata = {
  title: "How was your ride?",
  description: "Accessible Wheelchair Transport Sydney customer experience survey.",
  robots: { index: false, follow: false },
};

// Customer Experience Survey — link in the "How was your ride?" email (wheelchair bookings).
export default function SurveyPage() {
  return <CustomerSurvey />;
}
