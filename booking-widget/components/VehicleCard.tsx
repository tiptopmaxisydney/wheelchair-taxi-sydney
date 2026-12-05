import { LuggageIcon } from "@/booking-widget/components/icons/LuggageIcon";
import { PeoplesIcon } from "@/booking-widget/components/icons/PeoplesIcon";
import { SuitCaseIcon } from "@/booking-widget/components/icons/SuitCaseIcon";
import { IVehicleDetails } from "@/booking-widget/interfaces/createBooking";
import { Card } from "antd";

interface VehicleCardProps extends IVehicleDetails {
  showPricing: boolean;
  onButtonClick: any
  loading?: any,
  showPricingState?: any
  showBabyseatOption?: boolean
  selected?: boolean
}

const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle_name,
  vehicle_id,
  passenger,
  luggage,
  handbags,
  child_seat_charges,
  child_capsule_charges,
  wheel_chair_charges,
  max_babyseat,
  max_babycapsule,
  max_wheelchair,
  showPricing,
  base_fee,
  surcharge_amount,
  tax,
  gov_levy,
  airport_toll,
  one_way_amount,
  return_trip_amount,
  onButtonClick,
  loading,
  showBabyseatOption = false,
  selected = false,
}) => {
  const fare = base_fee + surcharge_amount + tax + gov_levy + airport_toll;
  const imageSrc = process.env.NEXT_PUBLIC_DEV_BUCKET_ROOT + vehicle_id.image;
  const extras = !showBabyseatOption ? [] : [
    child_seat_charges != null && Number(max_babyseat ?? 2) > 0 ? "child seats" : null,
    child_capsule_charges != null && Number(max_babycapsule ?? 2) > 0 ? "baby capsules" : null,
    wheel_chair_charges != null && Number(max_wheelchair ?? 2) > 0 ? "wheelchairs" : null,
  ].filter(Boolean) as string[];

  return (
  <Card
    className={[
      "vehicle_card w-full !rounded-2xl transition-colors",
      selected ? "!border-2 !border-[#0d1b2e]" : "!border !border-slate-200 hover:!border-[#0d1b2e]/40",
    ].join(" ")}
    styles={{ body: { padding: 14 } }}
  >
    {/* One compact row; the whole card is the Select button. Select is always shown (it used to
        wait for the price, so a slow/blocked price request left no way to choose). */}
    <button
      type="button"
      onClick={onButtonClick}
      aria-pressed={selected}
      className="flex w-full cursor-pointer items-center gap-3 sm:gap-5 border-0 bg-transparent p-0 text-left"
    >
      <span className="flex h-14 w-20 sm:h-[72px] sm:w-32 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc} alt={vehicle_name} className="max-h-14 sm:max-h-[72px] max-w-full object-contain" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] sm:text-base font-semibold leading-tight text-[#0d1b2e]">{vehicle_name}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 sm:gap-x-4 gap-y-0.5 text-xs sm:text-sm text-slate-600 [&_svg]:h-3.5 [&_svg]:w-3.5">
          <span className="inline-flex items-center gap-1" title="Passengers"><PeoplesIcon /> {passenger}<span className="hidden sm:inline">&nbsp;passengers</span></span>
          <span className="inline-flex items-center gap-1" title="Large suitcases"><SuitCaseIcon /> {luggage}<span className="hidden sm:inline">&nbsp;large bags</span></span>
          <span className="inline-flex items-center gap-1" title="Hand luggage"><LuggageIcon /> {handbags}<span className="hidden sm:inline">&nbsp;hand luggage</span></span>
        </span>
        {extras.length > 0 && <span className="mt-0.5 block text-[11px] sm:text-xs text-slate-500">Fits {extras.join(", ")}</span>}
      </span>
      <span className="flex flex-shrink-0 flex-col items-end gap-1">
        {loading ? (
          <span className="typing-indicator"><span></span><span></span><span></span></span>
        ) : showPricing ? (
          <>
            <span className="text-base sm:text-xl font-bold leading-tight text-[#0d1b2e]">${fare.toFixed(2)}</span>
            {return_trip_amount != null && (
              <span className="hidden sm:block text-[11px] text-slate-500">One way ${Number(one_way_amount ?? 0).toFixed(2)} · Return ${Number(return_trip_amount).toFixed(2)}</span>
            )}
          </>
        ) : null}
        <span className={`rounded-full px-3 py-1 sm:px-5 sm:py-1.5 text-xs sm:text-sm font-semibold text-white ${selected ? "bg-[#0d1b2e]" : "bg-[#1d69b4]"}`}>
          {selected ? "Selected ✓" : "Select"}
        </span>
      </span>
    </button>
  </Card>
  );
};

export default VehicleCard;
