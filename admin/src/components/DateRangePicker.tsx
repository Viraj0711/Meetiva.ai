import { useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";

type Range = { from: Date; to: Date } | undefined;

export function DateRangePicker({
  onChange,
}: {
  onChange: (range: Range) => void;
}) {
  const [range, setRange] = useState<Range>(undefined);

  return (
    <div className="flex items-center gap-3">
      <DayPicker
        mode="range"
        defaultMonth={new Date()}
        selected={range}
        onSelect={(sel) => {
          setRange(sel as Range);
          onChange(sel as Range);
        }}
        classNames={{
          root: "border border-[#E5F4F7] rounded-xl shadow-sm bg-white",
          month: "p-3",
          week: "flex flex-wrap gap-1",
          day: "w-8 h-8 rounded-lg flex items-center justify-center text-xs transition-colors cursor-pointer hover:bg-[#E5F4F7]",
          selected: "bg-[#06B6D4] text-white font-medium shadow-sm shadow-[#06B6D4]/30",
          range_start: "bg-[#06B6D4]/20 text-[#06B6D4] font-medium",
          range_middle: "bg-[#06B6D4]/10",
          range_end: "bg-[#06B6D4]/20 text-[#06B6D4] font-medium",
          today: "font-semibold text-[#06B6D4]",
        }}
      />
    </div>
  );
}
