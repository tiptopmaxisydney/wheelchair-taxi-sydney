"use client";

import BookingAppPromo from "./BookingAppPromo";
import { SuitCaseIcon } from "@/booking-widget/components/icons/SuitCaseIcon";
import { LuggageIcon } from "@/booking-widget/components/icons/LuggageIcon";
import { PeoplesIcon } from "@/booking-widget/components/icons/PeoplesIcon";
import ChildSeatIcon from "@/booking-widget/components/icons/ChildSeatIcon";
import WheelChairIcon from "@/booking-widget/components/icons/WheelChairIcon";
import BabyCapsule from "@/booking-widget/components/icons/BabyCapsule";
import PramIcon from "@/booking-widget/components/icons/PramIcon";
import FlightIcon from "@/booking-widget/components/icons/FlightIcon";
import ClockIcon from "@/booking-widget/components/icons/ClockIcon";
import Counter from "@/booking-widget/components/Counter";
import LuggageCounter from "@/booking-widget/components/LuggageCounter";
import { isAnswered, LUGGAGE_REQUIRED_MESSAGE, SPECIAL_REQUIRED_MESSAGE } from "@/booking-widget/utils/luggage";
import { IVehicleDetails } from "@/booking-widget/interfaces/createBooking";
import { Checkbox, DatePicker, Form, FormInstance, Input, Select } from "antd";
import { useEffect } from "react";
import VehicleCard from "./VehicleCard";
import WheelchairTypePicker from "./WheelchairTypePicker";

const TextArea = Input.TextArea;

interface Step2PassengerVehicleProps {
  vehicleDetails: IVehicleDetails[];
  loadingPrices: boolean;
  showPricing: boolean;
  selectedVehicleId?: string;
  vehicleInfo?: IVehicleDetails;
  onSelectVehicle: (vehicle: IVehicleDetails) => void;
  form: FormInstance;
  form2: FormInstance;
  maxPassenger: number;
  maxLuggage: number;
  showFlightFields: boolean;
  childSeatCount: number;
  childCapsuleCount: number;
  pramCount: number;
  onChildSeatChange: (value: number) => void;
  onChildCapsuleChange: (value: number) => void;
  onPramChange: (value: number) => void;
  airlineOptions: { label: string; options: { value: string; label: string }[] }[];
  airlineOptionsLoading: boolean;
  isReturnTrip: boolean;
  // Next Step was pressed with luggage not answered: highlight what's missing.
  luggageError: boolean;
  // Same for child seats / baby capsules / wheelchairs.
  specialError: boolean;
  // Wheelchairs chosen but no wheelchair type picked.
  wheelchairTypeError: boolean;
  onWheelchairTypePicked: () => void;
}

/** Which special-requirement counters this vehicle offers (only those must be answered). */
export function specialOptionsShown(vehicleInfo?: IVehicleDetails) {
  // This site's own rule: an option is offered whenever the vehicle has a charge and a max for it.
  return {
    seat: vehicleInfo?.child_seat_charges != null && Number(vehicleInfo?.max_babyseat ?? 2) > 0,
    capsule: vehicleInfo?.child_capsule_charges != null && Number(vehicleInfo?.max_babycapsule ?? 2) > 0,
    chair: vehicleInfo?.wheel_chair_charges != null && Number(vehicleInfo?.max_wheelchair ?? 2) > 0,
  };
}

const Step2PassengerVehicle: React.FC<Step2PassengerVehicleProps> = ({
  vehicleDetails,
  loadingPrices,
  showPricing,
  selectedVehicleId,
  vehicleInfo,
  onSelectVehicle,
  form,
  form2,
  maxPassenger,
  maxLuggage,
  showFlightFields,
  childSeatCount,
  childCapsuleCount,
  pramCount,
  onChildSeatChange,
  onChildCapsuleChange,
  onPramChange,
  airlineOptions,
  airlineOptionsLoading,
  isReturnTrip,
  luggageError,
  specialError,
  wheelchairTypeError,
  onWheelchairTypePicked,
}) => {
  const effectiveMaxHandbags = Number(vehicleInfo?.handbags);
  const effectiveMaxBabyseat = Number(vehicleInfo?.max_babyseat ?? 2);
  const effectiveMaxBabycapsule = Number(vehicleInfo?.max_babycapsule ?? 2);
  const effectiveMaxWheelchairs = Number(vehicleInfo?.max_wheelchair ?? 2);
  const effectiveMaxPram = Number(vehicleInfo?.max_pram ?? 2);

  // Fleet rules (same as the customer app): Sedan carries no baby seats/capsules or wheelchairs,
  // SUV carries no wheelchairs, even when the backend still returns charges/max for them.
  const shownOptions = specialOptionsShown(vehicleInfo);
  const showBabyseat = shownOptions.seat;
  const showBabycapsule = shownOptions.capsule;
  const showWheelchair = shownOptions.chair;
  const hasEquipmentOptions = showBabyseat || showBabycapsule || showWheelchair;

  // ── Flight Details (Airport Pickup only) — fields live on `form` (Step 1's
  // instance), not `form2`, since booking_transfer_type/transfer_point/arrival
  // date all live there too and the backend expects them together.
  const bookingTransferType = Form.useWatch("booking_transfer_type", form);
  const notesLength = ((Form.useWatch("notes", form2) as string | undefined) ?? "").length;
  const transferPointValue = Form.useWatch("transfer_point", form);
  const isAirportPickup = bookingTransferType === "airport_transfer" && transferPointValue === "pickup";
  // Return leg's own flight (Return Transfer Type, chosen on step 1).
  const returnTransferPoint = Form.useWatch("return_transfer_point", form);
  const isReturnAirport = isReturnTrip && bookingTransferType === "airport_transfer";
  const isReturnAirportPickup = isReturnAirport && returnTransferPoint === "pickup";
  const isReturnAirportDropoff = isReturnAirport && returnTransferPoint === "drop";

  // ── Luggage: each counter starts unanswered (null); "No luggage" answers all three with 0.
  const largeValue = Form.useWatch("luggage", form2);
  const handValue = Form.useWatch("handbags", form2);
  const pramValue = Form.useWatch("no_of_pram", form2);
  const noLuggage = !!Form.useWatch("no_luggage", form2);
  const setLuggage = (field: "luggage" | "handbags" | "no_of_pram", value: number) => {
    form2.setFieldValue(field, value);
    if (value > 0 && noLuggage) form2.setFieldValue("no_luggage", false);
    if (field === "no_of_pram") onPramChange(value);
  };
  const toggleNoLuggage = (checked: boolean) => {
    form2.setFieldValue("no_luggage", checked);
    if (checked) {
      form2.setFieldsValue({ luggage: 0, handbags: 0 });
      onPramChange(0);
    }
  };
  // A counter this vehicle can't take any of (max 0) is answered as 0 by itself.
  useEffect(() => {
    if (!vehicleInfo) return;
    if (effectiveMaxPram <= 0 && !isAnswered(pramValue)) onPramChange(0);
    if (effectiveMaxHandbags <= 0 && !isAnswered(handValue)) form2.setFieldValue("handbags", 0);
    if (maxLuggage <= 0 && !isAnswered(largeValue)) form2.setFieldValue("luggage", 0);
  }, [vehicleInfo, effectiveMaxPram, effectiveMaxHandbags, maxLuggage, pramValue, handValue, largeValue, form2, onPramChange]);
  const missing = (v: unknown) => luggageError && !noLuggage && !isAnswered(v);

  // ── Special requirements: same rule as luggage for the options this vehicle offers ──
  const seatValue = Form.useWatch("no_of_childseat", form2);
  const capsuleValue = Form.useWatch("no_of_childcapsule", form2);
  const chairValue = Form.useWatch("no_of_wheelchair", form2);
  const noSpecial = !!Form.useWatch("no_special", form2);
  const setSpecial = (field: "no_of_childseat" | "no_of_childcapsule" | "no_of_wheelchair", value: number) => {
    if (field === "no_of_childseat") onChildSeatChange(value);
    else if (field === "no_of_childcapsule") onChildCapsuleChange(value);
    else form2.setFieldValue("no_of_wheelchair", value);
    if (value > 0 && noSpecial) form2.setFieldValue("no_special", false);
  };
  const toggleNoSpecial = (checked: boolean) => {
    form2.setFieldValue("no_special", checked);
    if (!checked) return;
    if (showBabyseat) onChildSeatChange(0);
    if (showBabycapsule) onChildCapsuleChange(0);
    if (showWheelchair) form2.setFieldValue("no_of_wheelchair", 0);
  };
  const specialMissing = (shown: boolean, v: unknown) => specialError && shown && !noSpecial && !isAnswered(v);
  const showSpecialError = specialMissing(showBabyseat, seatValue) || specialMissing(showBabycapsule, capsuleValue) || specialMissing(showWheelchair, chairValue);
  const showLuggageError = missing(largeValue) || missing(handValue) || missing(pramValue);

  // Only the wheelchair-accessible vehicle is offered here — this widget exists
  // specifically for wheelchair taxi bookings.
  const wheelchairVehicles = vehicleDetails?.filter((vehicle) => vehicle.is_wheelchair_vehicle) ?? [];

  // Wheelchair taxi bookings start with 1 wheelchair (an answer, not a blank) — the customer can change it.
  useEffect(() => {
    if (showWheelchair && !isAnswered(chairValue)) form2.setFieldValue("no_of_wheelchair", 1);
  }, [showWheelchair, chairValue, form2]);

  return (
    <div>
      <h3 id="vehicles-section" className="fw-semibold mb-2 scroll-mt-24">Choose your vehicle</h3>
      <div className="grid grid-cols-1 gap-2.5 mb-4">
        {wheelchairVehicles.length > 0 ? (
          <>
            {wheelchairVehicles.map((vehicle, index) => (
              <VehicleCard
                key={index}
                {...vehicle}
                onButtonClick={() => {
                  onSelectVehicle(vehicle);
                }}
                showPricing={showPricing}
                loading={loadingPrices}
                showPricingState={showPricing}
                showBabyseatOption={true}
                selected={selectedVehicleId === vehicle.vehicle_id?._id}
              />
            ))}
          </>
        ) : (
          <p className="text-gray-500 sm:col-span-2">
            Enter your journey details to see available vehicles and pricing.
          </p>
        )}
      </div>

      {/* App promotion (Nexus › App Promotion); hidden while the campaign is off */}
      {showPricing && vehicleDetails?.length > 0 && <BookingAppPromo fare={Number((vehicleInfo as any)?.total_payable) || null} />}

      {vehicleInfo && (
        <div>
          <h3 id="passengers-section" className="fw-semibold mb-2 scroll-mt-24">Passengers</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
            <Counter
              key={`passenger-${maxPassenger}`}
              name="passenger"
              label="Passengers"
              description={`Maximum ${maxPassenger}`}
              icon={<PeoplesIcon />}
              initialValue={Math.min(Number(form2.getFieldValue("passenger")) || 1, maxPassenger)}
              min={1}
              max={maxPassenger}
              onChange={(value) => {
                form2.setFieldValue("passenger", value);
              }}
            />
          </div>

          <div id="luggage-section" className="scroll-mt-24">
            <h3 className="fw-semibold mb-1">Luggage <span className="text-red-500">*</span></h3>
            <p className="mb-2 text-xs text-slate-500">Tell us what you&apos;re bringing so we send a vehicle with enough room. Choose 0 if none.</p>
            {/* Registered so form2.validateFields() returns them; null = not answered */}
            <Form.Item name="luggage" hidden noStyle />
            <Form.Item name="handbags" hidden noStyle />
            <Form.Item name="no_of_pram" hidden noStyle />
            <Form.Item name="no_luggage" hidden noStyle />
            <Form.Item name="no_of_childseat" hidden noStyle />
            <Form.Item name="no_of_childcapsule" hidden noStyle />
            <Form.Item name="no_of_wheelchair" hidden noStyle />
            <Form.Item name="no_special" hidden noStyle />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
              <LuggageCounter
                label="Large suitcases"
                description={`Maximum ${maxLuggage}`}
                icon={<SuitCaseIcon />}
                value={largeValue}
                max={maxLuggage}
                invalid={missing(largeValue)}
                onChange={(v) => setLuggage("luggage", v)}
              />
              <LuggageCounter
                label="Hand luggage"
                description={`Maximum ${effectiveMaxHandbags}`}
                icon={<LuggageIcon />}
                value={handValue}
                max={effectiveMaxHandbags}
                invalid={missing(handValue)}
                onChange={(v) => setLuggage("handbags", v)}
              />
              <LuggageCounter
                label="Prams / strollers"
                description={effectiveMaxPram > 0 ? `Maximum ${effectiveMaxPram} · each pram uses one large suitcase slot` : "Not available for this vehicle"}
                icon={<PramIcon />}
                value={pramValue}
                max={effectiveMaxPram}
                invalid={missing(pramValue)}
                onChange={(v) => setLuggage("no_of_pram", v)}
              />
            </div>
            <label
              className={`mb-2 flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold text-[#0d1b2e] transition-colors ${
                noLuggage ? "border-[#0d1b2e] bg-[#0d1b2e]/5" : showLuggageError ? "border-red-500 bg-red-50/60" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <Checkbox checked={noLuggage} onChange={(e) => toggleNoLuggage(e.target.checked)} />
              I have no luggage or prams
            </label>
            {showLuggageError && (
              <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                {LUGGAGE_REQUIRED_MESSAGE}
              </p>
            )}
          </div>
          <div className="mb-4" />

          <h3 className="fw-semibold mb-2 text-[#0d1b2e]">Special requirements</h3>

          {hasEquipmentOptions ? (
            <div id="special-section" className="scroll-mt-24 mb-4">
              <p className="mb-2 text-xs text-slate-500">Tell us if you need any of these so the right vehicle comes. Choose 0 if none.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
                {showBabyseat && (
                  <LuggageCounter
                    label="Child seats"
                    description={`Price per seat $${(Number(vehicleInfo?.child_seat_charges) || 0).toFixed(2)} 
1 to 3 years`}
                    icon={<ChildSeatIcon />}
                    value={seatValue}
                    max={effectiveMaxBabyseat}
                    invalid={specialMissing(true, seatValue)}
                    onChange={(v) => setSpecial("no_of_childseat", v)}
                  />
                )}
                {showBabycapsule && (
                  <LuggageCounter
                    label="Baby capsules"
                    description={`Price per capsule $${(Number(vehicleInfo?.child_capsule_charges) || 0).toFixed(2)} 
0 to 12 months`}
                    icon={<BabyCapsule />}
                    value={capsuleValue}
                    max={effectiveMaxBabycapsule}
                    invalid={specialMissing(true, capsuleValue)}
                    onChange={(v) => setSpecial("no_of_childcapsule", v)}
                  />
                )}
                {showWheelchair && (
                  <LuggageCounter
                    label="Wheelchairs"
                    description={
                      vehicleInfo?.is_wheelchair_vehicle
                        ? `First chair included in fare; +$${Number(vehicleInfo?.wheel_chair_charges).toFixed(2)} per additional chair (4 chairs requires two vans)`
                        : `Price per chair $${Number(vehicleInfo?.wheel_chair_charges).toFixed(2)}`
                    }
                    icon={<WheelChairIcon />}
                    value={chairValue}
                    max={effectiveMaxWheelchairs}
                    invalid={specialMissing(true, chairValue)}
                    onChange={(v) => setSpecial("no_of_wheelchair", v)}
                  />
                )}
              </div>
              <label
                className={`mb-2 flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold text-[#0d1b2e] transition-colors ${
                  noSpecial ? "border-[#0d1b2e] bg-[#0d1b2e]/5" : showSpecialError ? "border-red-500 bg-red-50/60" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <Checkbox checked={noSpecial} onChange={(e) => toggleNoSpecial(e.target.checked)} />
                No child seats, baby capsules or wheelchairs needed
              </label>
              {showWheelchair && !noSpecial && Number(chairValue) > 0 && (
                <WheelchairTypePicker
                  form2={form2}
                  wheelchairCount={Number(chairValue)}
                  error={wheelchairTypeError}
                  onPicked={onWheelchairTypePicked}
                />
              )}
              {showSpecialError && (
                <p role="alert" className="mb-0 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                  {SPECIAL_REQUIRED_MESSAGE}
                </p>
              )}

            </div>
          ) : (
            <p className="text-gray-500 mb-5">
              No child seat, baby capsule, or wheelchair options for the selected vehicle.
            </p>
          )}

          {isAirportPickup && (
            <div className="mb-4">
              <h3 className="fw-semibold mb-2 text-[#0d1b2e]">Flight Details</h3>
              <Form form={form} component={false}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-[44px] transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
                    <span className="flex-shrink-0 flex items-center">
                      <FlightIcon />
                    </span>
                    <Form.Item name="airline" className="w-100 mb-0 flex-1" noStyle>
                      <Select
                        size="large"
                        variant="borderless"
                        className="w-100 !h-[42px] !p-0 [&_.ant-select-selector]:!h-[42px] [&_.ant-select-selector]:!items-center [&_.ant-select-selection-item]:!h-[42px] [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!h-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px] [&_.ant-select-selection-search-input]:!h-[42px] [&_.ant-select-selection-search-input]:!leading-[42px]"
                        placeholder="Select Airline"
                        allowClear
                        showSearch
                        options={airlineOptions}
                        loading={airlineOptionsLoading}
                        disabled={airlineOptionsLoading}
                        filterOption={(input, option: any) =>
                          !!option?.label && option.label.toLowerCase().includes(input.toLowerCase())
                        }
                      />
                    </Form.Item>
                  </div>

                  <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-[44px] transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
                    <span className="flex-shrink-0 flex items-center">
                      <FlightIcon />
                    </span>
                    <Form.Item name="flight_number" className="w-100 mb-0 flex-1" noStyle>
                      <Input type="text" size="large" variant="borderless" className="!p-0" placeholder="Enter Flight Number" />
                    </Form.Item>
                  </div>

                  <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-[44px] transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
                    <span className="flex-shrink-0 flex items-center">
                      <ClockIcon />
                    </span>
                    <Form.Item name="flight_arrival_time" className="w-100 mb-0 flex-1" noStyle>
                      <DatePicker
                        size="large"
                        variant="borderless"
                        inputReadOnly
                        className="w-100 !p-0"
                        showTime={{ format: "hh:mm A", use12Hours: true }}
                        format="DD MMM YYYY hh:mm A"
                        placeholder="Flight Arrival Time"
                        suffixIcon=""
                      />
                    </Form.Item>
                  </div>
                </div>
              </Form>
            </div>
          )}

          {(isReturnAirportPickup || isReturnAirportDropoff) && (
            <div className="mb-4">
              <h3 className="fw-semibold mb-2 text-[#0d1b2e]">
                {isReturnAirportPickup ? "Return Flight Details" : "Return Flight"}{" "}
                {isReturnAirportDropoff && <span className="text-sm font-normal text-slate-500">(optional)</span>}
              </h3>
              <Form form={form} component={false}>
                {isReturnAirportPickup ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-[44px] transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
                      <span className="flex-shrink-0 flex items-center">
                        <FlightIcon />
                      </span>
                      <Form.Item name="return_airline" className="w-100 mb-0 flex-1" noStyle>
                        <Select
                          size="large"
                          variant="borderless"
                          className="w-100 !h-[42px] !p-0 [&_.ant-select-selector]:!h-[42px] [&_.ant-select-selector]:!items-center [&_.ant-select-selection-item]:!h-[42px] [&_.ant-select-selection-item]:!leading-[42px] [&_.ant-select-selection-placeholder]:!h-[42px] [&_.ant-select-selection-placeholder]:!leading-[42px] [&_.ant-select-selection-search-input]:!h-[42px] [&_.ant-select-selection-search-input]:!leading-[42px]"
                          placeholder="Select Airline"
                          allowClear
                          showSearch
                          options={airlineOptions}
                          loading={airlineOptionsLoading}
                          disabled={airlineOptionsLoading}
                          filterOption={(input, option: any) =>
                            !!option?.label && option.label.toLowerCase().includes(input.toLowerCase())
                          }
                        />
                      </Form.Item>
                    </div>

                    <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-[44px] transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
                      <span className="flex-shrink-0 flex items-center">
                        <FlightIcon />
                      </span>
                      <Form.Item name="return_flight_number" className="w-100 mb-0 flex-1" noStyle>
                        <Input type="text" size="large" variant="borderless" className="!p-0" placeholder="Return Flight Number" />
                      </Form.Item>
                    </div>

                    <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-[44px] transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
                      <span className="flex-shrink-0 flex items-center">
                        <ClockIcon />
                      </span>
                      <Form.Item name="return_flight_arrival_time" className="w-100 mb-0 flex-1" noStyle>
                        <DatePicker
                          size="large"
                          variant="borderless"
                          inputReadOnly
                          className="w-100 !p-0"
                          showTime={{ format: "hh:mm A", use12Hours: true }}
                          format="DD MMM YYYY hh:mm A"
                          placeholder="Flight Arrival Time"
                          suffixIcon=""
                        />
                      </Form.Item>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-[44px] transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
                      <span className="flex-shrink-0 flex items-center">
                        <ClockIcon />
                      </span>
                      <Form.Item name="return_flight_departure_time" className="w-100 mb-0 flex-1" noStyle>
                        <DatePicker
                          size="large"
                          variant="borderless"
                          inputReadOnly
                          className="w-100 !p-0"
                          showTime={{ format: "hh:mm A", use12Hours: true }}
                          format="DD MMM YYYY hh:mm A"
                          placeholder="Flight Departure Time"
                          suffixIcon=""
                        />
                      </Form.Item>
                    </div>
                  </div>
                )}
              </Form>
              <p className="mt-2 mb-0 text-xs text-slate-500">
                {isReturnAirportPickup
                  ? "We track your return flight. Your return pickup time is the return date and time you chose on step 1."
                  : "Helps your driver get you to the airport on time. Your return pickup time is the return date and time you chose on step 1."}
              </p>
            </div>
          )}

          <div className="w-100">
            <h3 className="fw-semibold mb-2 text-[#0d1b2e]">Notes for your driver <span className="text-sm font-normal text-slate-500">(optional)</span></h3>
            <div className="border border-slate-200 rounded-xl px-3 py-2 transition-colors focus-within:border-[#0d1b2e] focus-within:ring-2 focus-within:ring-[#0d1b2e]/10">
              {/* initialValue "" keeps the untouched field defined — the submit check rejects undefined values. */}
              <Form.Item className="mb-0" name={'notes'} initialValue="" noStyle>
                <TextArea
                  size="large"
                  variant="borderless"
                  className="!p-0 !resize-none placeholder:text-slate-300"
                  placeholder="Anything the driver should know? e.g. gate code, meeting point, wheelchair access details"
                  rows={3}
                  maxLength={500}
                />
              </Form.Item>
              <div className="text-right text-xs text-slate-400 select-none">{notesLength}/500</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Step2PassengerVehicle;
