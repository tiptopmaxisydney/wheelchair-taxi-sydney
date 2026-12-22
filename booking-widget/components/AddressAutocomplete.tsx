import React, { useMemo, useRef, useState } from "react";
import { AutoComplete, Input } from "antd";
import { SavedAddress, center, country } from "@/booking-widget/utils/api";
import { loadGoogleMapScript } from "@/booking-widget/utils/CommonFunctions";
import { track } from "@/booking-widget/utils/monitor";

export interface AddressSelection {
  address: string;
  lat: string;
  lng: string;
  name?: string;
  source: "local" | "google";
  place_id?: string;
  savedAddressId?: string;
}

interface AddressOption {
  value: string;
  label: React.ReactNode;
  source: "local" | "google";
  id?: string;
  place_id?: string;
  lat?: string;
  lng?: string;
  name?: string;
}

interface AddressAutocompleteProps {
  value?: string;
  onChange?: (value: string) => void;
  onResolve?: (result: AddressSelection) => void;
  placeholder?: string;
  className?: string;
  bordered?: boolean;
  disabled?: boolean;
}

const DETAIL_FIELDS = ["place_id", "formatted_address", "geometry", "name"];

// Strips Google's plus-code segment out of a formatted address, matching this
// app's existing address-display convention.
function stripPlusCode(address: string) {
  return address
    .split(",")
    .filter((part) => !part.includes("+"))
    .join(",")
    .replace(/^,\s*/, "");
}

function debounce<T extends (...args: any[]) => void>(fn: T, wait: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

// Suggestion row: bold place / street on the first line, the rest of the address (suburb, state,
// postcode) under it. Both wrap — nothing is cut off with "...", so the customer can check it.
function splitAddress(text: string, main?: string, secondary?: string) {
  if (main) return { title: main, detail: secondary || "" };
  const cut = text.indexOf(",");
  return cut > 0 ? { title: text.slice(0, cut).trim(), detail: text.slice(cut + 1).trim() } : { title: text, detail: "" };
}

function renderOptionLabel(text: string, source: "local" | "google", main?: string, secondary?: string) {
  const { title, detail } = splitAddress(text, main, secondary);
  return (
    <div className="flex items-start gap-2.5 py-0.5" title={text}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-[3px] h-4 w-4 shrink-0 fill-amber-500">
        <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
      </svg>
      <div className="min-w-0 flex-1">
        <div className="whitespace-normal break-words text-[14px] font-semibold leading-snug text-slate-900">{title}</div>
        {detail && <div className="whitespace-normal break-words text-[12.5px] leading-snug text-slate-500">{detail}</div>}
      </div>
      <span
        className={
          source === "local"
            ? "mt-0.5 shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700"
            : "mt-0.5 shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700"
        }
      >
        {source === "local" ? "S" : "G"}
      </span>
    </div>
  );
}

function getBiasBounds(field: "pickup" | "other") {
  const km = field === "pickup" ? 50 : 165;
  const degreesChange = km / 111.32;
  const box = {
    north: center.lat + degreesChange,
    south: center.lat - degreesChange,
    east: center.lng + degreesChange / Math.cos((center.lat * Math.PI) / 180),
    west: center.lng - degreesChange / Math.cos((center.lat * Math.PI) / 180),
  };
  return new google.maps.LatLngBounds(
    new google.maps.LatLng(box.south, box.west),
    new google.maps.LatLng(box.north, box.east)
  );
}

// Local-first address search: saved-address cache results first, Google
// suggestions always appended below them (after a debounce).
const AddressAutocomplete: React.FC<AddressAutocompleteProps & { biasField?: "pickup" | "other" }> = ({
  value,
  onChange,
  onResolve,
  placeholder,
  className,
  bordered = true,
  disabled,
  biasField = "other",
}) => {
  const [options, setOptions] = useState<AddressOption[]>([]);
  // The dropdown spans the visible field (the bordered box around the icon, input and "+ Stop"),
  // not just the narrow input inside it, and never runs off a small phone screen.
  const boxRef = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState<{ width: number; dx: number } | null>(null);
  const measurePopup = () => {
    const el = boxRef.current;
    if (!el || typeof window === "undefined") return;
    let field: HTMLElement = el;
    let node = el.parentElement;
    for (let n = 0; node && n < 4; n++, node = node.parentElement) {
      const cs = window.getComputedStyle(node);
      if (parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0) { field = node; break; }
    }
    const f = field.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const width = Math.round(Math.min(Math.max(f.width, e.width), vw - 16));
    let left = f.left;
    if (left + width > vw - 8) left = vw - 8 - width;
    if (left < 8) left = 8;
    const dx = Math.round(left - e.left);
    setPopup((p) => (p && p.width === width && p.dx === dx ? p : { width, dx }));
  };
  const fetchRef = useRef(0);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const autocompleteServiceRef = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null);

  const ensureGoogleServices = () =>
    new Promise<boolean>((resolve) => {
      try {
        loadGoogleMapScript(() => {
          try {
            const places = (window as any).google?.maps?.places;
            if (!places) {
              console.log("Google Places library not available");
              resolve(false);
              return;
            }
            if (!autocompleteServiceRef.current) {
              autocompleteServiceRef.current = new places.AutocompleteService();
            }
            if (!placesServiceRef.current) {
              placesServiceRef.current = new places.PlacesService(document.createElement("div"));
            }
            if (!sessionTokenRef.current) {
              sessionTokenRef.current = new places.AutocompleteSessionToken();
            }
            resolve(true);
          } catch (err) {
            console.log("Google Places init error", err);
            resolve(false);
          }
        });
      } catch (err) {
        console.log("Google Maps script load error", err);
        resolve(false);
      }
    });

  const getGooglePredictions = (text: string) =>
    new Promise<AddressOption[]>(async (resolve) => {
      const ready = await ensureGoogleServices();
      if (!ready || !autocompleteServiceRef.current) return resolve([]);
      try {
        autocompleteServiceRef.current.getPlacePredictions(
          {
            input: text,
            sessionToken: sessionTokenRef.current,
            bounds: getBiasBounds(biasField),
            componentRestrictions: { country },
            strictBounds: true,
          } as any,
          (predictions, status) => {
            if (status !== google.maps.places.PlacesServiceStatus.OK || !predictions) {
              if (status !== google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
                track("address_lookup_failed", { error_category: "google_places", error_code: String(status).slice(0, 40) });
                console.log("Google predictions status", status);
              }
              return resolve([]);
            }
            resolve(
              predictions.map((p) => ({
                value: p.description,
                label: renderOptionLabel(p.description, "google", p.structured_formatting?.main_text, p.structured_formatting?.secondary_text),
                source: "google" as const,
                place_id: p.place_id,
              }))
            );
          }
        );
      } catch (err) {
        console.log("Google predictions error", err);
        resolve([]);
      }
    });

  // Saved addresses first, Google suggestions always added underneath as the fallback
  // (previously Google was skipped whenever any saved address matched, so a loose
  // saved match hid the real address).
  const runSearch = async (text: string) => {
    fetchRef.current += 1;
    const fetchId = fetchRef.current;

    if (!text || text.trim().length < 2) {
      setOptions([]);
      return;
    }

    let localOptions: AddressOption[] = [];
    try {
      const localRes: any = await SavedAddress.search(text);
      if (fetchId !== fetchRef.current) return;
      localOptions = (localRes?.data || []).map((item: any) => ({
        value: item.display_name,
        label: renderOptionLabel(item.display_name, "local"),
        source: "local" as const,
        id: item._id,
        lat: String(item.latitude),
        lng: String(item.longitude),
        name: item.display_name,
      }));
      if (localOptions.length) setOptions(localOptions);
    } catch (err) {
      console.log("saved address search error", err);
    }

    const googleOptions = await getGooglePredictions(text);
    if (fetchId !== fetchRef.current) return;

    const seen = new Set(localOptions.map((o) => o.value.trim().toLowerCase()));
    setOptions([
      ...localOptions,
      ...googleOptions.filter((o) => !seen.has(o.value.trim().toLowerCase())),
    ]);
  };

  const debouncedSearch = useMemo(() => debounce(runSearch, 400), []);

  const handleSelect = async (selected: string, option: AddressOption) => {
    if (option.source === "local") {
      if (option.id) {
        SavedAddress.markUsed(option.id).catch((err: any) => console.log("saved address markUsed error", err));
      }
      onChange?.(option.value);
      onResolve?.({
        address: option.value,
        lat: option.lat || "",
        lng: option.lng || "",
        name: option.name,
        source: "local",
        savedAddressId: option.id,
      });
      return;
    }

    const ready = await ensureGoogleServices();
    if (!ready || !placesServiceRef.current || !option.place_id) return;

    placesServiceRef.current.getDetails(
      { placeId: option.place_id, fields: DETAIL_FIELDS, sessionToken: sessionTokenRef.current || undefined },
      (place, status) => {
        sessionTokenRef.current = new google.maps.places.AutocompleteSessionToken();
        if (status !== google.maps.places.PlacesServiceStatus.OK || !place) return;

        // Keep the exact text the user picked from the dropdown rather than Google's
        // resolved formatted_address, which can drop a landmark's name (e.g. selecting
        // "Sydney Opera House..." would otherwise come back as "Bennelong Point...").
        const address = stripPlusCode(selected);
        const lat = place.geometry?.location?.lat().toString() || "";
        const lng = place.geometry?.location?.lng().toString() || "";

        if (place.geometry?.location) {
          SavedAddress.resolve({
            place_id: place.place_id,
            formatted_address: address,
            latitude: place.geometry.location.lat(),
            longitude: place.geometry.location.lng(),
            name: place.name,
          }).catch((err: any) => console.log("saved address resolve error", err));
        }

        onChange?.(address);
        onResolve?.({ address, lat, lng, name: place.name, source: "google", place_id: place.place_id });
      }
    );
  };

  return (
    <div ref={boxRef} className="w-full min-w-0">
    <AutoComplete
      value={value}
      options={options}
      style={{ width: "100%" }}
      popupMatchSelectWidth={popup?.width ?? true}
      dropdownAlign={popup ? { offset: [popup.dx, 6] } : undefined}
      listHeight={320}
      virtual={false}
      popupClassName="address-ac-popup !z-[1300] !rounded-xl !p-1 [&_.ant-select-item]:!rounded-lg [&_.ant-select-item]:!px-2.5 [&_.ant-select-item]:!py-2 [&_.ant-select-item-option-content]:!whitespace-normal [&_.ant-select-item-option-content]:!overflow-visible"
      onDropdownVisibleChange={(open) => { if (open) measurePopup(); }}
      // Vertically centre the typed text in the field (it sat at the top, above the row's icon).
      className="[&_.ant-select-selection-search]:!flex [&_.ant-select-selection-search]:!items-center"
      disabled={disabled}
      onSearch={(text) => {
        measurePopup();
        onChange?.(text);
        debouncedSearch(text);
      }}
      onSelect={(selected, option) => handleSelect(selected, option as AddressOption)}
      onFocus={() => {
        measurePopup();
        ensureGoogleServices();
      }}
    >
      <Input
        type="text"
        size="large"
        bordered={bordered}
        className={className}
        placeholder={placeholder}
        // Long picked addresses are cut off in the one-line box: the full text shows on hover / long-press.
        title={value || undefined}
      />
    </AutoComplete>
    </div>
  );
};

export default AddressAutocomplete;
