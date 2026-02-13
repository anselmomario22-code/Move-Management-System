import { useState, useRef, useEffect } from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { parse, format, isValid } from "date-fns";

interface DateInputProps {
  value: string;
  onChange: (isoValue: string) => void;
  includeTime?: boolean;
  placeholder?: string;
  "data-testid"?: string;
  className?: string;
  minDate?: Date;
}

function maskDateInput(raw: string, includeTime: boolean): string {
  const digits = raw.replace(/\D/g, "");
  let result = "";
  for (let i = 0; i < digits.length; i++) {
    if (i === 2 || i === 4) result += "/";
    if (i === 8 && includeTime) result += " ";
    if (i === 10 && includeTime) result += ":";
    if (!includeTime && i >= 8) break;
    if (includeTime && i >= 12) break;
    result += digits[i];
  }
  return result;
}

function parseDDMMYYYY(text: string, includeTime: boolean): Date | null {
  const fmt = includeTime ? "dd/MM/yyyy HH:mm" : "dd/MM/yyyy";
  const d = parse(text, fmt, new Date());
  if (isValid(d) && d.getFullYear() > 1900 && d.getFullYear() < 2100) {
    return d;
  }
  return null;
}

function isoToDisplay(iso: string, includeTime: boolean): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (!isValid(d)) return "";
    return includeTime
      ? format(d, "dd/MM/yyyy HH:mm")
      : format(d, "dd/MM/yyyy");
  } catch {
    return "";
  }
}

function dateToIso(d: Date, includeTime: boolean): string {
  if (includeTime) {
    return format(d, "yyyy-MM-dd'T'HH:mm");
  }
  return format(d, "yyyy-MM-dd");
}

export function DateInput({
  value,
  onChange,
  includeTime = false,
  placeholder,
  className,
  minDate,
  ...props
}: DateInputProps) {
  const [displayValue, setDisplayValue] = useState(() => isoToDisplay(value, includeTime));
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const expectedFormat = includeTime ? "DD/MM/YYYY HH:MM" : "DD/MM/YYYY";

  useEffect(() => {
    const newDisplay = isoToDisplay(value, includeTime);
    if (newDisplay !== displayValue) {
      setDisplayValue(newDisplay);
    }
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = maskDateInput(e.target.value, includeTime);
    setDisplayValue(masked);

    const expectedLen = includeTime ? 16 : 10;
    if (masked.length === expectedLen) {
      const parsed = parseDDMMYYYY(masked, includeTime);
      if (parsed) {
        onChange(dateToIso(parsed, includeTime));
      }
    } else if (masked.length === 0) {
      onChange("");
    }
  };

  const handleBlur = () => {
    const expectedLen = includeTime ? 16 : 10;
    if (displayValue.length > 0 && displayValue.length < expectedLen) {
      const parsed = parseDDMMYYYY(displayValue, includeTime);
      if (!parsed) {
        setDisplayValue(isoToDisplay(value, includeTime));
      }
    }
  };

  const handleCalendarSelect = (date: Date | undefined) => {
    if (!date) return;
    if (includeTime) {
      const currentParsed = parseDDMMYYYY(displayValue, true);
      if (currentParsed) {
        date.setHours(currentParsed.getHours(), currentParsed.getMinutes());
      }
    }
    const iso = dateToIso(date, includeTime);
    onChange(iso);
    setDisplayValue(isoToDisplay(iso, includeTime));
    if (!includeTime) {
      setOpen(false);
    }
  };

  const selectedDate = value ? new Date(value) : undefined;

  return (
    <div className="relative">
      <div className="flex gap-1.5 items-center">
        <Input
          ref={inputRef}
          value={displayValue}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder={placeholder || expectedFormat}
          className={className || "h-12"}
          data-testid={props["data-testid"]}
          inputMode="numeric"
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              data-testid={props["data-testid"] ? `${props["data-testid"]}-calendar` : undefined}
            >
              <CalendarIcon className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleCalendarSelect}
              fromDate={minDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>
      <p className="text-xs text-muted-foreground mt-1">{expectedFormat}</p>
    </div>
  );
}
