import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { getRegionalConfig, getAllRegionalConfigs, applyPhoneMask, type RegionalConfig } from "@/lib/regional";

const COUNTRY_FLAGS: Record<string, string> = {
  BR: "\u{1F1E7}\u{1F1F7}",
  US: "\u{1F1FA}\u{1F1F8}",
  AE: "\u{1F1E6}\u{1F1EA}",
  SA: "\u{1F1F8}\u{1F1E6}",
  QA: "\u{1F1F6}\u{1F1E6}",
  KW: "\u{1F1F0}\u{1F1FC}",
  BH: "\u{1F1E7}\u{1F1ED}",
  OM: "\u{1F1F4}\u{1F1F2}",
  MX: "\u{1F1F2}\u{1F1FD}",
  AR: "\u{1F1E6}\u{1F1F7}",
  CO: "\u{1F1E8}\u{1F1F4}",
  CL: "\u{1F1E8}\u{1F1F1}",
  PE: "\u{1F1F5}\u{1F1EA}",
  EG: "\u{1F1EA}\u{1F1EC}",
  JO: "\u{1F1EF}\u{1F1F4}",
  LB: "\u{1F1F1}\u{1F1E7}",
  GB: "\u{1F1EC}\u{1F1E7}",
  PT: "\u{1F1F5}\u{1F1F9}",
};

const COUNTRY_ORDER = [
  "BR", "US", "AE", "SA", "QA", "KW", "BH", "OM",
  "MX", "AR", "CO", "CL", "PE", "EG", "JO", "LB", "GB", "PT",
];

export function getFullPhoneNumber(phone: string, countryCode: string): string {
  if (!phone) return "";
  const config = getRegionalConfig(countryCode);
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  return `${config.phoneCode}${digits}`;
}

interface PhoneCountrySelectorProps {
  selectedCountry: string;
  onCountryChange: (countryCode: string) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  "data-testid"?: string;
  className?: string;
}

export function PhoneCountrySelector({
  selectedCountry,
  onCountryChange,
  phone,
  onPhoneChange,
  "data-testid": testId,
  className = "",
}: PhoneCountrySelectorProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const config = getRegionalConfig(selectedCountry);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [dropdownOpen]);

  const handleCountrySelect = (code: string) => {
    onCountryChange(code);
    setDropdownOpen(false);
  };

  const handlePhoneInput = (value: string) => {
    onPhoneChange(applyPhoneMask(value, config));
  };

  return (
    <div className={`flex gap-1 ${className}`} ref={dropdownRef}>
      <div className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-1 h-9 px-2 rounded-md border border-input bg-background text-sm hover-elevate whitespace-nowrap"
          data-testid={testId ? `${testId}-country-btn` : "phone-country-btn"}
        >
          <span className="text-base leading-none">{COUNTRY_FLAGS[selectedCountry] || COUNTRY_FLAGS.BR}</span>
          <span className="text-xs text-muted-foreground">{config.phoneCode}</span>
          <ChevronDown className="w-3 h-3 text-muted-foreground" />
        </button>
        {dropdownOpen && (
          <div className="absolute top-full left-0 mt-1 z-50 w-56 max-h-64 overflow-y-auto rounded-md border border-input bg-popover shadow-md">
            {COUNTRY_ORDER.map((code) => {
              const c = getRegionalConfig(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleCountrySelect(code)}
                  className={`flex items-center gap-2 w-full px-3 py-2 text-sm text-left hover-elevate ${
                    code === selectedCountry ? "bg-accent" : ""
                  }`}
                  data-testid={testId ? `${testId}-option-${code}` : `phone-country-option-${code}`}
                >
                  <span className="text-base leading-none">{COUNTRY_FLAGS[code]}</span>
                  <span className="flex-1 truncate">{c.countryName}</span>
                  <span className="text-xs text-muted-foreground">{c.phoneCode}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <input
        type="tel"
        value={phone}
        onChange={(e) => handlePhoneInput(e.target.value)}
        placeholder={config.phonePlaceholder}
        maxLength={config.phoneMaxLength}
        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        data-testid={testId || "input-phone"}
      />
    </div>
  );
}
