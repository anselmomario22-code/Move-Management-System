import { useState, useCallback, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Locate, Loader2, Map, CheckCircle, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getUserCountryCode } from "@/lib/currency";
import { useTranslation } from "@/lib/i18n";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface LocationInputProps {
  value: string;
  onChange: (address: string, lat?: number, lng?: number) => void;
  placeholder?: string;
  className?: string;
  autoDetect?: boolean;
  "data-testid"?: string;
}

interface Suggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: number;
}

function MapClickHandler({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapRecenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 15);
  }, [lat, lng, map]);
  return null;
}

function getPostalCodeLabel(country: string): string {
  const labels: Record<string, string> = {
    BR: "CEP", PT: "Código Postal", US: "Zip Code", CA: "Postal Code",
    GB: "Postcode", AU: "Postcode", DE: "PLZ", FR: "Code Postal",
    ES: "Código Postal", MX: "Código Postal", AR: "Código Postal",
    CO: "Código Postal", CL: "Código Postal", AE: "P.O. Box",
    SA: "الرمز البريدي", IN: "PIN Code", JP: "〒",
  };
  return labels[country] || "Postal Code";
}

function getPostalCodePlaceholder(country: string): string {
  const placeholders: Record<string, string> = {
    BR: "00000-000", US: "00000", CA: "A1A 1A1", GB: "SW1A 1AA",
    DE: "10115", FR: "75001", PT: "1000-001", MX: "01000",
  };
  return placeholders[country] || "00000";
}

export function LocationInput({ 
  value, 
  onChange, 
  placeholder = "Enter address or use GPS",
  className,
  autoDetect = false,
  "data-testid": testId
}: LocationInputProps) {
  const { t } = useTranslation();
  const detectedCountry = getUserCountryCode();
  const [isLocating, setIsLocating] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapPosition, setMapPosition] = useState<{ lat: number; lng: number }>({ lat: -23.5505, lng: -46.6333 });
  const [userCountry, setUserCountry] = useState<string>(detectedCountry || "");
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [postalCode, setPostalCode] = useState("");
  const [isSearchingPostal, setIsSearchingPostal] = useState(false);
  const [postalError, setPostalError] = useState("");
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoDetectedRef = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const searchByPostalCode = useCallback(async () => {
    if (!postalCode.trim()) return;
    setIsSearchingPostal(true);
    setPostalError("");
    const cleanCode = postalCode.replace(/\D/g, "");
    const country = userCountry || detectedCountry || "BR";

    try {
      const isBrazilianCep = cleanCode.length === 8 && /^\d{8}$/.test(cleanCode);
      if (isBrazilianCep) {
        const res = await fetch(`https://viacep.com.br/ws/${cleanCode}/json/`);
        if (res.ok) {
          const data = await res.json();
          if (!data.erro) {
            const address = `${data.logradouro || ""}, ${data.bairro || ""}, ${data.localidade} - ${data.uf}, ${data.cep}`.replace(/^,\s*/, "").replace(/,\s*,/g, ",");
            const geoRes = await fetch(
              `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1&countrycodes=br`,
              { headers: { "User-Agent": "MAAV-MovingApp/1.0" } }
            );
            if (geoRes.ok) {
              const geoData = await geoRes.json();
              if (geoData.length > 0) {
                const lat = parseFloat(geoData[0].lat);
                const lng = parseFloat(geoData[0].lon);
                setCoords({ lat, lng });
                setMapPosition({ lat, lng });
                onChange(address, lat, lng);
                setLocationConfirmed(true);
                setIsSearchingPostal(false);
                return;
              }
            }
            setCoords(null);
            onChange(address);
            setLocationConfirmed(false);
            setIsSearchingPostal(false);
            return;
          }
        }
      }

      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(postalCode.trim())}&format=json&limit=1${country ? `&countrycodes=${country.toLowerCase()}` : ""}`,
        { headers: { "User-Agent": "MAAV-MovingApp/1.0" } }
      );
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        if (geoData.length > 0) {
          const lat = parseFloat(geoData[0].lat);
          const lng = parseFloat(geoData[0].lon);
          setCoords({ lat, lng });
          setMapPosition({ lat, lng });
          onChange(geoData[0].display_name, lat, lng);
          setLocationConfirmed(true);
          setIsSearchingPostal(false);
          return;
        }
      }
      setCoords(null);
      setLocationConfirmed(false);
      setPostalError(t("booking.postalCodeNotFound"));
    } catch {
      setCoords(null);
      setLocationConfirmed(false);
      setPostalError(t("booking.postalCodeNotFound"));
    } finally {
      setIsSearchingPostal(false);
    }
  }, [postalCode, userCountry, detectedCountry, onChange, t]);

  const reverseGeocode = useCallback(async (lat: number, lng: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`,
        { headers: { "Accept-Language": "en", "User-Agent": "MAAV-MovingApp/1.0" } }
      );
      if (response.ok) {
        const data = await response.json();
        if (data.address?.country_code) {
          setUserCountry(data.address.country_code.toUpperCase());
        }
        return data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      }
    } catch {}
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }, []);

  useEffect(() => {
    if (autoDetectedRef.current) return;
    autoDetectedRef.current = true;

    if (!navigator.geolocation) return;

    const doDetect = autoDetect && !value;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setMapPosition({ lat: latitude, lng: longitude });

        if (doDetect) {
          setIsLocating(true);
          const displayName = await reverseGeocode(latitude, longitude);
          setCoords({ lat: latitude, lng: longitude });
          onChangeRef.current(displayName, latitude, longitude);
          setLocationConfirmed(false);
          setIsLocating(false);
        } else {
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
              { headers: { "Accept-Language": "en", "User-Agent": "MAAV-MovingApp/1.0" } }
            );
            if (response.ok) {
              const data = await response.json();
              setUserCountry(data.address?.country_code?.toUpperCase() || "");
            }
          } catch {}
        }
      },
      () => {},
      { enableHighAccuracy: false, timeout: 5000 }
    );
  }, [autoDetect, value, reverseGeocode]);

  const searchAddresses = useCallback(async (query: string) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    try {
      let url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`;
      if (userCountry) {
        url += `&countrycodes=${userCountry.toLowerCase()}`;
      }

      const response = await fetch(url, {
        headers: { "Accept-Language": "en", "User-Agent": "MAAV-MovingApp/1.0" }
      });

      if (response.ok) {
        const data: Suggestion[] = await response.json();
        setSuggestions(data);
        setShowSuggestions(data.length > 0);
      }
    } catch {
      setSuggestions([]);
    } finally {
      setIsSearching(false);
    }
  }, [userCountry]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setLocationConfirmed(false);
    setCoords(null);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      searchAddresses(newValue);
    }, 300);
  };

  const selectSuggestion = (suggestion: Suggestion) => {
    const lat = parseFloat(suggestion.lat);
    const lng = parseFloat(suggestion.lon);
    setCoords({ lat, lng });
    setLocationConfirmed(true);
    onChange(suggestion.display_name, lat, lng);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const detectLocation = useCallback(async () => {
    if (!navigator.geolocation) return;

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        setMapPosition({ lat: latitude, lng: longitude });

        const displayName = await reverseGeocode(latitude, longitude);
        onChange(displayName, latitude, longitude);
        setLocationConfirmed(true);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [onChange, reverseGeocode]);

  const handleMapClick = async (lat: number, lng: number) => {
    setMapPosition({ lat, lng });
    const displayName = await reverseGeocode(lat, lng);
    setCoords({ lat, lng });
    onChange(displayName, lat, lng);
    setLocationConfirmed(false);
  };

  const confirmLocation = () => {
    setLocationConfirmed(true);
  };

  const confirmMapSelection = () => {
    setLocationConfirmed(true);
    setMapOpen(false);
  };

  const postalLabel = getPostalCodeLabel(detectedCountry || "BR");
  const postalPlaceholder = getPostalCodePlaceholder(detectedCountry || "BR");

  return (
    <div className="relative space-y-2">
      <div className="flex gap-1.5 items-end">
        <div className="flex-1">
          <label className="text-xs text-muted-foreground font-medium mb-1 block">{postalLabel}</label>
          <div className="flex gap-1.5">
            <Input
              data-testid={testId ? `${testId}-postal` : "input-postal"}
              value={postalCode}
              onChange={(e) => { setPostalCode(e.target.value); setPostalError(""); }}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), searchByPostalCode())}
              placeholder={postalPlaceholder}
              className="w-36"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={searchByPostalCode}
              disabled={isSearchingPostal || !postalCode.trim()}
              data-testid={testId ? `${testId}-postal-search` : "postal-search"}
            >
              {isSearchingPostal ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </Button>
          </div>
          {postalError && <p className="text-xs text-destructive mt-0.5">{postalError}</p>}
        </div>
      </div>

      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
            <Input
              ref={inputRef}
              data-testid={testId}
              value={value}
              onChange={handleInputChange}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder={placeholder}
              className={`pl-10 pr-10 ${className || ''}`}
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
            )}
            
            {showSuggestions && suggestions.length > 0 && (
              <div 
                className="absolute z-50 mt-1 bg-background border border-border rounded-md shadow-lg max-h-80 overflow-y-auto"
                style={{ minWidth: "100%", width: "max-content", maxWidth: "min(500px, 90vw)", left: 0 }}
                data-testid={testId ? `${testId}-suggestions` : undefined}
              >
                {suggestions.map((suggestion) => (
                  <div
                    key={suggestion.place_id}
                    role="option"
                    tabIndex={0}
                    className="px-4 py-3 text-left flex items-start gap-3 border-b last:border-b-0 cursor-pointer hover-elevate"
                    onClick={() => selectSuggestion(suggestion)}
                    onKeyDown={(e) => e.key === 'Enter' && selectSuggestion(suggestion)}
                    data-testid={testId ? `${testId}-suggestion-${suggestion.place_id}` : undefined}
                  >
                    <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <span className="text-sm text-foreground whitespace-normal break-words">
                      {suggestion.display_name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={detectLocation}
            disabled={isLocating}
            data-testid={testId ? `${testId}-locate` : undefined}
            title="Use current location"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Locate className="w-4 h-4" />
            )}
          </Button>

          <Dialog open={mapOpen} onOpenChange={setMapOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                data-testid={testId ? `${testId}-map` : undefined}
                title="Select on map"
              >
                <Map className="w-4 h-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden">
              <DialogHeader className="p-4 pb-2">
                <DialogTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  Select Location on Map
                </DialogTitle>
                <p className="text-sm text-muted-foreground">
                  Click on the map to drop a pin at your desired location
                </p>
              </DialogHeader>
              <div className="h-[400px] w-full">
                <MapContainer
                  center={[mapPosition.lat, mapPosition.lng]}
                  zoom={13}
                  style={{ height: "100%", width: "100%" }}
                  className="z-0"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapClickHandler onLocationSelect={handleMapClick} />
                  <MapRecenter lat={mapPosition.lat} lng={mapPosition.lng} />
                  {coords && (
                    <Marker position={[coords.lat, coords.lng]} />
                  )}
                </MapContainer>
              </div>
              <div className="p-4 pt-2 border-t bg-muted/20">
                {coords ? (
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="w-4 h-4 text-primary" />
                      <span className="text-muted-foreground">
                        {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                      </span>
                    </div>
                    <Button 
                      onClick={confirmMapSelection}
                      data-testid={testId ? `${testId}-confirm-map` : undefined}
                    >
                      Confirm Location
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center">
                    Click on the map to select a location
                  </p>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {value && value.length > 0 && (
        <div className="p-2.5 bg-muted/40 rounded-lg border border-border/60" data-testid={testId ? `${testId}-full-address` : "full-address"}>
          <div className="flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
            <p className="text-sm text-foreground leading-relaxed break-words">{value}</p>
          </div>
          {coords && (
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs text-muted-foreground">
                GPS: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </span>
              {locationConfirmed ? (
                <Badge variant="default" className="text-xs" data-testid={testId ? `${testId}-confirmed` : undefined}>
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Confirmed
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={confirmLocation}
                  className="text-xs h-6"
                  data-testid={testId ? `${testId}-confirm-btn` : undefined}
                >
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Confirm this location
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
