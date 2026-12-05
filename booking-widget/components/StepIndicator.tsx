import React from "react";

export const STEP_LABELS = [
  "Journey Details",
  "Passenger Info & Requirements",
  "Your Details",
  "Confirm & Book",
];

interface StepIndicatorProps {
  currentStep: number;
  // Completed steps (✓) can be clicked to go back to them. Later steps can't be skipped to.
  onStepClick?: (step: number) => void;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep, onStepClick }) => {
  return (
    <div className="mb-4">
    <div className="flex items-start w-full overflow-x-auto px-1 py-2">
      {STEP_LABELS.map((label, index) => {
        const step = index + 1;
        const isActive = step === currentStep;
        const isComplete = step < currentStep;
        const clickable = isComplete && !!onStepClick;
        return (
          <React.Fragment key={label}>
            {/* Narrow form: fixed-width steps, labels wrap. Wide enough (@2xl): steps size to their label on one line. */}
            <div
              className={`flex flex-col items-center flex-shrink-0 w-16 sm:w-20 md:w-auto ${clickable ? "cursor-pointer group" : ""}`}
              {...(clickable
                ? {
                    role: "button",
                    tabIndex: 0,
                    title: `Go back to ${label}`,
                    "aria-label": `Go back to step ${step}: ${label}`,
                    onClick: () => onStepClick!(step),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onStepClick!(step);
                      }
                    },
                  }
                : {})}
            >
              <div
                className={[
                  "w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all",
                  isActive
                    ? "bg-[#0d1b2e] text-white ring-4 ring-[#0d1b2e]/15"
                    : isComplete
                    ? "bg-white text-[#0d1b2e] border-2 border-[#0d1b2e] group-hover:bg-[#0d1b2e] group-hover:text-white"
                    : "bg-[#E9EAF0] text-[#9AA0B4]",
                ].join(" ")}
              >
                {isComplete ? "✓" : step}
              </div>
              <span
                className={[
                  // Narrow form: labels hidden (they wrapped into an unreadable column); the caption below names the step.
                  "hidden sm:block mt-2 text-xs text-center leading-tight md:whitespace-nowrap",
                  isActive ? "text-[#0d1b2e] font-semibold" : clickable ? "text-[#0d1b2e] group-hover:underline" : "text-[#9AA0B4]",
                ].join(" ")}
              >
                {label}
              </span>
            </div>
            {step < STEP_LABELS.length && (
              <div
                className={[
                  "h-px flex-1 min-w-3 mx-1 md:mx-2 mt-[18px] md:mt-[20px]",
                  isComplete ? "bg-[#0d1b2e]" : "bg-[#E9EAF0]",
                ].join(" ")}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
    {/* Narrow form: one clear line saying where the customer is. */}
    <p className="sm:hidden mt-1 mb-0 text-center text-sm text-slate-500">
      Step {currentStep} of {STEP_LABELS.length}: <span className="font-semibold text-[#0d1b2e]">{STEP_LABELS[currentStep - 1]}</span>
    </p>
    </div>
  );
};

export default StepIndicator;
