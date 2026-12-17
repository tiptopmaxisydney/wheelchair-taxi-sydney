"use client";

import { WHEELCHAIR_TYPE_REQUIRED_MESSAGE, wheelchairRequestFields } from "@/booking-widget/utils/wheelchairTypes";
import { useCallback, useContext, useEffect, useMemo, useState, useRef } from "react";
import { Form, FormInstance, message } from "antd";
import { IVehicleDetails, IVehicleTypeOptions } from "@/booking-widget/interfaces/createBooking";
import { GlobalContext } from "@/booking-widget/context/Provider";
import henceforthApi from "@/booking-widget/utils/api";
import StepIndicator from "./StepIndicator";
import Step1JourneyDetails from "./Step1JourneyDetails";
import Step2PassengerVehicle, { specialOptionsShown } from "./Step2PassengerVehicle";
import Step4YourDetails from "./Step4YourDetails";
import Step5ConfirmBook from "./Step5ConfirmBook";
import PolicyDrawers from "./PolicyDrawers";
import PricingErrorPanel from "./PricingErrorPanel";
import { track } from "@/booking-widget/utils/monitor";
import { fareTotal } from "@/booking-widget/utils/monitorFare";
import BookingSummaryPanel from "./BookingSummaryPanel";
import { isLuggageAnswered, isSpecialAnswered, LUGGAGE_REQUIRED_MESSAGE, SPECIAL_REQUIRED_MESSAGE } from "@/booking-widget/utils/luggage";
import { Stop } from "./Step1JourneyDetails";

interface BookingWizardProps {
  form: FormInstance;
  form2: FormInstance;
  vehicleOptions: IVehicleTypeOptions[];
  vehicleDetails: IVehicleDetails[];
  setBookingFormData: any;
  loadingPrices: boolean;
  showPricing: boolean;
  loadingSubmit: boolean;
  currentStep: number;
  setCurrentStep: (step: number) => void;
  onSetDetailsData: (value: any) => void;
  onSubmit: () => void;
  stops?: Stop[];
  distanceKm?: number;
  durationMins?: number;
}

const BookingWizard: React.FC<BookingWizardProps> = ({
  form,
  form2,
  vehicleOptions,
  vehicleDetails,
  setBookingFormData,
  loadingPrices,
  showPricing,
  loadingSubmit,
  currentStep,
  setCurrentStep,
  onSetDetailsData,
  onSubmit,
  stops,
  distanceKm,
  durationMins,
}) => {
  const selectedVehicleId = Form.useWatch("vehicle_id", form);
  const vehicleInfo = vehicleDetails.find(
    (v) => v.vehicle_id?._id === selectedVehicleId
  );

  // Step 2 only offers the wheelchair-accessible vehicle, so default it to
  // selected as soon as pricing loads instead of making the user click it.
  // Derived as a plain string (not the whole vehicleDetails array) so the effect
  // below only re-runs when the actual id changes, not on every pricing refetch —
  // form.setFieldValue on this form also holds dayjs values (date/time pickers),
  // and re-triggering AntD's watch diffing on every refetch is what was surfacing
  // the "There may be circular references" warning from rc-util's isEqual.
  const wheelchairVehicleId = useMemo(
    () => vehicleDetails.find((v) => v.is_wheelchair_vehicle)?.vehicle_id?._id,
    [vehicleDetails]
  );

  useEffect(() => {
    if (wheelchairVehicleId && form.getFieldValue("vehicle_id") !== wheelchairVehicleId) {
      form.setFieldValue("vehicle_id", wheelchairVehicleId);
    }
  }, [wheelchairVehicleId, form]);

  const bookingTransferType = Form.useWatch("booking_transfer_type", form);
  const transferPointValue = Form.useWatch("transfer_point", form);
  const isAirportTransfer = bookingTransferType === "airport_transfer";
  const isAirportPickupBooking = isAirportTransfer && transferPointValue === "pickup";

  const { Toast } = useContext(GlobalContext);
  const [isReturnTrip, setIsReturnTrip] = useState(false);
  // Return Transfer Type: the return leg's own airport pickup / drop-off (step 1) + flight (step 2).
  const returnTransferPoint = Form.useWatch("return_transfer_point", form);
  const isReturnAirport = isAirportTransfer && isReturnTrip;
  const isReturnAirportPickup = isReturnAirport && returnTransferPoint === "pickup";
  const [airlineOptions, setAirlineOptions] = useState<{ label: string; options: { value: string; label: string }[] }[]>([]);
  const [airlineOptionsLoading, setAirlineOptionsLoading] = useState(false);

  useEffect(() => {
    if (!(isAirportPickupBooking || isReturnAirportPickup) || airlineOptions.length) return;
    (async () => {
      try {
        setAirlineOptionsLoading(true);
        const res: any = await henceforthApi.createBooking.getAirlines();
        const data = res?.data ?? [];
        const domestic = data.filter((item: any) => item.type === "domestic");
        const international = data.filter((item: any) => item.type === "international");
        setAirlineOptions([
          { label: "Domestic Airlines", options: domestic },
          { label: "International Airlines", options: international },
        ]);
      } catch (error) {
        Toast?.error(error);
      } finally {
        setAirlineOptionsLoading(false);
      }
    })();
  }, [isAirportPickupBooking, isReturnAirportPickup]);

  const [showFlightFields, setShowFlightFields] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [isAgreed, setIsAgreed] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isRefundOpen, setIsRefundOpen] = useState(false);
  // Next Step pressed on step 2 with luggage not answered (highlights the counters in red).
  const [luggageError, setLuggageError] = useState(false);
  const [specialError, setSpecialError] = useState(false);
  const [wheelchairTypeError, setWheelchairTypeError] = useState(false);
  // Book Now pressed without ticking the terms consent: highlight it instead of disabling the button.
  const [consentError, setConsentError] = useState(false);

  const watch2 = Form.useWatch([], form2);
  const childSeatCount = watch2?.no_of_childseat || 0;
  const childCapsuleCount = watch2?.no_of_childcapsule || 0;
  const wheelchairCount = watch2?.no_of_wheelchair || 0;
  const pramCount = watch2?.no_of_pram || 0;

  // Dynamic caps driven by wheelchair count
  const maxPassenger =
    wheelchairCount === 1 ? 5 :
    wheelchairCount >= 2 ? 3 :
    Number(vehicleInfo?.passenger) || 0;

  // Each pram/stroller fitted takes up one large-suitcase slot — no separate charge, just
  // less room. Applied on top of the wheelchair-driven override above.
  const baseMaxLuggage =
    wheelchairCount >= 1 ? 7 :
    Number(vehicleInfo?.luggage) || 0;
  const maxLuggage = Math.max(0, baseMaxLuggage - pramCount);

  const handleChildSeatChange = useCallback((newSeatValue: number) => {
    form2.setFieldValue("no_of_childseat", newSeatValue);
  }, [form2]);

  const handleChildCapsuleChange = useCallback((newCapsuleValue: number) => {
    form2.setFieldValue("no_of_childcapsule", newCapsuleValue);
  }, [form2]);

  const handlePramChange = useCallback((newPramValue: number) => {
    form2.setFieldValue("no_of_pram", newPramValue);
  }, [form2]);

  useEffect(() => {
    const newFilters = new Set(selectedFilters);
    if (watch2?.no_of_childseat) {
      newFilters.add("child_seat");
    } else {
      newFilters.delete("child_seat");
    }

    if (watch2?.no_of_wheelchair) {
      newFilters.add("wheel_chair");
    } else {
      newFilters.delete("wheel_chair");
    }
    if (watch2?.no_of_childcapsule) {
      newFilters.add("child_capsule");
    } else {
      newFilters.delete("child_capsule");
    }

    setSelectedFilters(Array.from(newFilters));
  }, [watch2?.no_of_childseat, watch2?.no_of_wheelchair, watch2?.no_of_childcapsule]);

  // Clamp passenger and luggage whenever wheelchair or pram count changes
  useEffect(() => {
    const currentPassenger = Number(form2.getFieldValue("passenger")) || 1;
    const currentLuggage = Number(form2.getFieldValue("luggage")) || 0;
    if (currentPassenger > maxPassenger) {
      form2.setFieldValue("passenger", maxPassenger);
    }
    if (currentLuggage > maxLuggage) {
      form2.setFieldValue("luggage", maxLuggage);
    }
  }, [wheelchairCount, maxPassenger, pramCount, maxLuggage]);

  const handleSelectVehicle = (vehicle: IVehicleDetails) => {
    form.setFieldValue("vehicle_id", vehicle?.vehicle_id?._id);
    track("vehicle_selected", { vehicle_type: vehicle?.vehicle_name || undefined, fare: fareTotal(vehicle) });
    // Take the customer straight to the next thing to fill in (the vehicle list is above it).
    setTimeout(() => document.getElementById("passengers-section")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  };

  // Every step change (Next, Back, or clicking a completed step) brings the top of the form into
  // view, below any fixed/sticky site header. Skipped on first load so the page doesn't jump.
  const lastStepRef = useRef(currentStep);
  useEffect(() => {
    if (lastStepRef.current === currentStep) return;
    lastStepRef.current = currentStep;
    const id = window.setTimeout(() => {
      const formTop = document.getElementById("top-booking-form");
      if (!formTop) return;
      const header = document.querySelector("header");
      const headerPos = header ? getComputedStyle(header).position : "";
      const offset = header && (headerPos === "fixed" || headerPos === "sticky") ? header.getBoundingClientRect().height : 0;
      const y = formTop.getBoundingClientRect().top + window.scrollY - offset - 12;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }, 60);
    return () => window.clearTimeout(id);
  }, [currentStep]);

  const handleNext = async () => {
    try {
      if (currentStep === 1) {
        // The time picker saves its value a moment after it loses focus. Close it and wait, or a
        // quick tap on Next says "Enter time" although a time is showing.
        (document.activeElement as HTMLElement | null)?.blur?.();
        await new Promise((resolve) => setTimeout(resolve, 150));
        const fields = [
          "pickup_address",
          "drop_address",
          "stops_check",
          "date",
          "time",
          ...(isAirportTransfer ? ["transfer_point"] : []),
          ...(isAirportPickupBooking ? ["airport_pickup_type"] : []),
          ...(isReturnTrip
            ? ["return_pickup_address", "return_drop_address", "return_date", "return_time"]
            : []),
          ...(isReturnAirport ? ["return_transfer_point"] : []),
          ...(isReturnAirportPickup ? ["return_airport_pickup_type"] : []),
        ];
        await form.validateFields(fields);
        track("journey_details_completed", {
          journey_type: isReturnTrip ? "return" : "one_way",
          booking_type: isAirportTransfer ? "airport" : "general",
        });
      } else if (currentStep === 2) {
        if (!vehicleInfo) {
          track("validation_failed", { step: 2, fields: ["vehicle"] });
          message.error("Please choose a vehicle first.");
          document.getElementById("vehicles-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        await form.validateFields(["vehicle_id"]);
        // Luggage, and the child seats / capsules / wheelchairs this vehicle offers, must be
        // answered (0 counts, or the "none" tick box). Both sections are flagged at once.
        const step2Values = form2.getFieldsValue(true);
        const luggageOk = isLuggageAnswered(step2Values);
        const specialOk = isSpecialAnswered(step2Values, specialOptionsShown(vehicleInfo));
        setLuggageError(!luggageOk);
        setSpecialError(!specialOk);
        if (!luggageOk || !specialOk) {
          track("validation_failed", { step: 2, fields: [...(!luggageOk ? ["luggage"] : []), ...(!specialOk ? ["special_requirements"] : [])] });
          message.error(!luggageOk ? LUGGAGE_REQUIRED_MESSAGE : SPECIAL_REQUIRED_MESSAGE);
          document.getElementById(!luggageOk ? "luggage-section" : "special-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        // Wheelchairs need their type (same as Nexus), so the booking arrives ready for dispatch.
        const chairsChosen = !step2Values.no_special && Number(step2Values.no_of_wheelchair) > 0;
        const typeMissing = chairsChosen && !step2Values.wheelchair_type;
        setWheelchairTypeError(typeMissing);
        if (typeMissing) {
          track("validation_failed", { step: 2, fields: ["wheelchair_type"] });
          message.error(WHEELCHAIR_TYPE_REQUIRED_MESSAGE);
          document.getElementById("wheelchair-type-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        track("extras_selected", { vehicle_type: vehicleInfo?.vehicle_name || undefined });
      } else if (currentStep === 3) {
        await form2.validateFields(["name", "phone", "email", "country_code"]);
        track("passenger_details_completed");
      }
      setCurrentStep(Math.min(currentStep + 1, 4));
    } catch (err: any) {
      // Field NAMES only (never what the customer typed).
      const fields = Array.isArray(err?.errorFields) ? err.errorFields.map((f: any) => String(f?.name?.[0] ?? "")).filter(Boolean) : [];
      if (fields.length) track("validation_failed", { step: currentStep, fields });
      else console.error("Validate Failed:", err);
    }
  };

  const handleBack = () => {
    setCurrentStep(Math.max(currentStep - 1, 1));
  };

  const handleBookNow = () => {
    if (!isAgreed) {
      setConsentError(true);
      message.error("Please tick the box to agree to the Terms & Conditions and Refund Policy before booking.");
      document.getElementById("booking-consent")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    form2
      .validateFields()
      .then((values) => {
        const { no_luggage, no_special, wheelchair_type, wheelchair_details, ...details } = values as any;
        const chairs = no_special ? 0 : details.no_of_wheelchair ?? 0;
        onSetDetailsData({
          ...details,
          // Only sent with wheelchairs (empty values would block the booking from submitting).
          ...wheelchairRequestFields({ wheelchair_type, wheelchair_details }, chairs),
          // Options this vehicle doesn't offer (never asked) go as 0; asked ones were answered on step 2.
          no_of_childseat: no_special ? 0 : details.no_of_childseat ?? 0,
          no_of_childcapsule: no_special ? 0 : details.no_of_childcapsule ?? 0,
          no_of_wheelchair: no_special ? 0 : details.no_of_wheelchair ?? 0,
          // Answered on step 2 (counters or "I have no luggage or prams") — never a default 0.
          ...(no_luggage ? { luggage: 0, handbags: 0, no_of_pram: 0 } : {}),
          luggage_confirmed: true,
          filter: selectedFilters,
        });
      })
      .then(() => onSubmit())
      .catch((info) => {
        console.error("Validate Failed:", info);
      });
  };

  const showSummary = currentStep === 2 || currentStep === 3;

  // Every step change (Next, Back, or "Edit" in the summary panel) brings the top of the
  // form back into view — otherwise the guest is left at the bottom of the previous step.
  // Skipped on first render so the page doesn't jump to the form on load.
  const wizardRef = useRef<HTMLDivElement>(null);

  // While the form is on screen, hide the site's own bottom Call/WhatsApp/Book bar (phones) so it
  // doesn't cover the form's sticky Back / Next bar.
  useEffect(() => {
    const el = wizardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      document.body.classList.toggle("tt-booking-in-view", entry.isIntersecting);
      if (entry.isIntersecting) track("booking_form_viewed", {}, { onceKey: "viewed" });
    }, { threshold: 0.05 });
    // First interaction with the form = the customer started a booking.
    const onStart = () => track("booking_started", {}, { onceKey: "started" });
    el.addEventListener("focusin", onStart, { once: true });
    el.addEventListener("pointerdown", onStart, { once: true });
    io.observe(el);
    return () => {
      el.removeEventListener("focusin", onStart);
      el.removeEventListener("pointerdown", onStart);
      io.disconnect();
      document.body.classList.remove("tt-booking-in-view");
    };
  }, []);
  const previousStepRef = useRef(currentStep);
  useEffect(() => {
    if (previousStepRef.current === currentStep) return;
    previousStepRef.current = currentStep;
    const el = wizardRef.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  }, [currentStep]);

  return (
    <div
      ref={wizardRef}
      // Clears the site's sticky header when scrolled to.
      style={{ scrollMarginTop: 96 }}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-6"
    >
      <StepIndicator currentStep={currentStep} onStepClick={(step) => step < currentStep && setCurrentStep(step)} />

      {/* Steps 2–3: the step on the left, "Your transfer" (earlier choices) on the right.
          Step 4 (Confirm) already shows the full summary, so it keeps the full width. */}
      <div className={showSummary ? "grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_260px] md:items-start lg:grid-cols-[minmax(0,1fr)_300px]" : ""}>
      <div className="min-w-0">
      <div className={currentStep === 1 ? "" : "hidden"}>
        <Step1JourneyDetails
          form={form}
          vehicleOptions={vehicleOptions}
          setBookingFormData={setBookingFormData}
          onAirportPickupChange={setShowFlightFields}
          onReturnTripChange={setIsReturnTrip}
        />
      </div>

      <Form form={form2} component={false}>
        <div className={currentStep === 2 ? "" : "hidden"}>
          <PricingErrorPanel />
          <Step2PassengerVehicle
            vehicleDetails={vehicleDetails}
            loadingPrices={loadingPrices}
            showPricing={showPricing}
            selectedVehicleId={selectedVehicleId}
            vehicleInfo={vehicleInfo}
            onSelectVehicle={handleSelectVehicle}
            form={form}
            form2={form2}
            maxPassenger={maxPassenger}
            maxLuggage={maxLuggage}
            showFlightFields={showFlightFields}
            childSeatCount={childSeatCount}
            childCapsuleCount={childCapsuleCount}
            pramCount={pramCount}
            onChildSeatChange={handleChildSeatChange}
            onChildCapsuleChange={handleChildCapsuleChange}
            onPramChange={handlePramChange}
            airlineOptions={airlineOptions}
            airlineOptionsLoading={airlineOptionsLoading}
            isReturnTrip={isReturnTrip}
            luggageError={luggageError}
            specialError={specialError}
            wheelchairTypeError={wheelchairTypeError}
            onWheelchairTypePicked={() => setWheelchairTypeError(false)}
          />
        </div>

        <div className={currentStep === 3 ? "" : "hidden"}>
          <Step4YourDetails form={form2} />
        </div>
      </Form>

      <div className={currentStep === 4 ? "" : "hidden"}>
        <Step5ConfirmBook
          form={form}
          form2={form2}
          vehicleInfo={vehicleInfo}
          isReturnTrip={isReturnTrip}
          isAirportTransfer={isAirportTransfer}
          isAirportPickupBooking={isAirportPickupBooking}
          childSeatCount={childSeatCount}
          childCapsuleCount={childCapsuleCount}
          wheelchairCount={wheelchairCount}
          pramCount={pramCount}
          airlineOptions={airlineOptions}
          isAgreed={isAgreed}
          setIsAgreed={(agreed: boolean) => {
            setIsAgreed(agreed);
            if (agreed) setConsentError(false);
          }}
          consentError={consentError && !isAgreed}
          onOpenTerms={() => setIsTermsOpen(true)}
          onOpenRefund={() => setIsRefundOpen(true)}
        />
      </div>
      </div>

      {showSummary && (
        <BookingSummaryPanel
          currentStep={currentStep}
          form={form}
          form2={form2}
          vehicleInfo={vehicleInfo}
          isReturnTrip={isReturnTrip}
          isAirportTransfer={isAirportTransfer}
          isAirportPickupBooking={isAirportPickupBooking}
          stops={stops}
          distanceKm={distanceKm}
          durationMins={durationMins}
          childSeatCount={childSeatCount}
          childCapsuleCount={childCapsuleCount}
          wheelchairCount={wheelchairCount}
          pramCount={pramCount}
          airlineOptions={airlineOptions}
          onEditStep={setCurrentStep}
        />
      )}
      </div>

      {/* The Back / Next bar sticks to the bottom of the screen while the form is in view (all sizes),
          spanning the card edge to edge (card padding: p-4, md:p-6). */}
      <div className="tt-wizard-nav sticky bottom-0 z-30 flex items-center justify-between gap-3 mt-4 pt-3 -mx-4 px-4 md:-mx-6 md:px-6 pb-[calc(12px+env(safe-area-inset-bottom))] bg-white rounded-b-2xl border-t border-slate-100 shadow-[0_-6px_16px_rgba(13,27,46,0.08)]">
        <button
          type="button"
          onClick={handleBack}
          disabled={currentStep === 1}
          className="max-md:py-3 max-md:px-6 rounded-full px-5 py-2 text-sm font-semibold border transition-colors border-[#0d1b2e] text-[#0d1b2e] hover:bg-[#0d1b2e]/5 disabled:border-slate-200 disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-transparent"
        >
          Back
        </button>
        {currentStep < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="max-md:flex-1 max-md:py-3 max-md:text-base rounded-full px-6 py-2 text-sm font-semibold bg-[#1d69b4] text-white transition-colors hover:bg-[#ff3802] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#1d69b4]"
          >
            Next Step
          </button>
        ) : (
          <button
            type="button"
            onClick={handleBookNow}
            disabled={loadingSubmit}
            className="max-md:flex-1 max-md:py-3 max-md:text-base rounded-full px-6 py-2 text-sm font-semibold bg-[#1d69b4] text-white transition-colors hover:bg-[#ff3802] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#1d69b4]"
          >
            {loadingSubmit ? "Booking..." : "Book Now"}
          </button>
        )}
      </div>

      <PolicyDrawers
        isTermsOpen={isTermsOpen}
        setIsTermsOpen={setIsTermsOpen}
        isRefundOpen={isRefundOpen}
        setIsRefundOpen={setIsRefundOpen}
      />
    </div>
  );
};

export default BookingWizard;
