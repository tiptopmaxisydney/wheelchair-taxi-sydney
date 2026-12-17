"use client";

import { Form, FormInstance, Input, InputNumber } from "antd";
import { useState } from "react";
import {
  WHEELCHAIR_TYPES,
  WHEELCHAIR_TYPE_REQUIRED_MESSAGE,
  wheelchairCheckReasons,
  wheelchairImageUrl,
} from "@/booking-widget/utils/wheelchairTypes";

interface Props {
  form2: FormInstance;
  wheelchairCount: number;
  /** Next Step was pressed without a type picked. */
  error: boolean;
  onPicked?: () => void;
}

/**
 * Wheelchair type cards + optional size & weight — the same choices staff see in Nexus, so the
 * booking arrives with the type set. Values live on form2: wheelchair_type, wheelchair_details.*.
 */
export default function WheelchairTypePicker({ form2, wheelchairCount, error, onPicked }: Props) {
  const type: string | undefined = Form.useWatch("wheelchair_type", form2);
  const details = Form.useWatch("wheelchair_details", form2);
  const [sizeOpen, setSizeOpen] = useState(false);
  const reasons = wheelchairCheckReasons(type, details);

  const sizeInput = (name: string, label: string, unit: string, max: number) => (
    <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
      {label}
      <Form.Item name={["wheelchair_details", name]} noStyle>
        <InputNumber min={1} max={max} precision={0} controls={false} suffix={unit} placeholder="—" className="!w-full" />
      </Form.Item>
    </label>
  );

  return (
    <div id="wheelchair-type-section" className="mb-3 scroll-mt-24 rounded-xl border border-slate-200 p-3">
      <Form.Item name="wheelchair_type" hidden noStyle />
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="mb-0 text-sm font-semibold text-[#0d1b2e]">
          Wheelchair type <span className="text-red-500">*</span>
        </h4>
        <span className="text-xs text-slate-500">
          {wheelchairCount} wheelchair{wheelchairCount === 1 ? "" : "s"} on this booking
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 @xl:grid-cols-4" role="radiogroup" aria-label="Wheelchair type">
        {WHEELCHAIR_TYPES.map((t) => {
          const active = type === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                form2.setFieldValue("wheelchair_type", t.key);
                onPicked?.();
              }}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 bg-white p-2.5 text-center transition-colors ${
                active ? "border-[#0d1b2e] bg-[#0d1b2e]/5" : error ? "border-red-400" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={wheelchairImageUrl(t.key)} alt="" className="h-14 w-auto object-contain" loading="lazy" />
              <span className="text-[13px] font-bold leading-tight text-[#0d1b2e]">{t.label}</span>
              <span className="text-[11.5px] leading-snug text-slate-600">{t.short}</span>
              <span className="text-[11px] leading-snug text-slate-400">{t.typical}</span>
            </button>
          );
        })}
      </div>

      {error && !type && (
        <p role="alert" className="mb-0 mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {WHEELCHAIR_TYPE_REQUIRED_MESSAGE}
        </p>
      )}

      {reasons.length > 0 && (
        <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <b>We&apos;ll confirm the vehicle fits before your trip:</b>
          <ul className="mb-0 mt-1 list-disc pl-4">
            {reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={() => setSizeOpen((v) => !v)}
        className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-[#1677ff]"
        aria-expanded={sizeOpen}
      >
        {sizeOpen ? "− Hide size & weight" : "+ Add size & weight (optional)"}
      </button>
      {/* Kept mounted so typed values stay when the section is closed. */}
      <div className={sizeOpen ? "mt-2" : "hidden"}>
        <p className="mb-2 text-xs text-slate-500">Helps us confirm the vehicle fits. Total weight = wheelchair + passenger.</p>
        <div className="grid grid-cols-2 gap-2 @xl:grid-cols-4">
          {sizeInput("width_cm", "Width", "cm", 300)}
          {sizeInput("length_cm", "Length", "cm", 400)}
          {sizeInput("height_cm", "Height", "cm", 300)}
          {sizeInput("weight_kg", "Total weight", "kg", 1000)}
        </div>
        <label className="mt-2 flex flex-col gap-1 text-xs font-semibold text-slate-600">
          Special requirements
          <Form.Item name={["wheelchair_details", "special_requirements"]} noStyle>
            <Input.TextArea maxLength={500} autoSize={{ minRows: 2, maxRows: 4 }} placeholder="e.g. tilt-in-space, needs extra headroom" />
          </Form.Item>
        </label>
      </div>
    </div>
  );
}
