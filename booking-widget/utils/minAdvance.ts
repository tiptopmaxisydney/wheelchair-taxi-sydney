import { useEffect, useState } from "react";
import dayjs from "dayjs";
import henceforthApi from "@/booking-widget/utils/api";

const DEFAULTS = {
  minutes: 30,
  message: "Please select a pickup time at least {minutes} minutes from the current time.",
};

/** Minimum notice set in Nexus (BUG-173). Uses 30 until it loads, or if it can't be loaded. */
export function useMinAdvance() {
  const [rule, setRule] = useState(DEFAULTS);
  useEffect(() => {
    let live = true;
    henceforthApi.createBooking
      .getFormConfig()
      .then((res: any) => {
        const d = res?.data?.date_time;
        if (live && Number.isInteger(d?.min_advance_booking_minutes)) {
          setRule({ minutes: d.min_advance_booking_minutes, message: d.message || DEFAULTS.message });
        }
      })
      .catch(() => {}); // keep 30
    return () => {
      live = false;
    };
  }, []);
  return rule;
}

/** Error text when the pickup is too soon, otherwise null. */
export function pickupTimeError(date: any, time: any, rule: { minutes: number; message: string }, now = dayjs()) {
  if (!date || !time) return null;
  const pickup = dayjs(date).hour(dayjs(time).hour()).minute(dayjs(time).minute()).second(0).millisecond(0);
  // Whole minutes: at 10:00:40 a 10:30 pickup still counts as 30 minutes away.
  const thisMinute = now.second(0).millisecond(0);
  if (pickup.isBefore(thisMinute)) return "Pickup time cannot be in the past.";
  if (pickup.isBefore(thisMinute.add(rule.minutes, "minute"))) return rule.message.replace("{minutes}", String(rule.minutes));
  return null;
}
