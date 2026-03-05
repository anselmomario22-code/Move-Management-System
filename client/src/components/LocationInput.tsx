import { useState, useCallback, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Locate, Loader2, Map, CheckCircle, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { GoogleMap, Marker } from "@react-google-maps/api";
import { useGoogleMaps } from "@/hooks/use-google-maps";
import { getUserCountryCode } from "@/lib/currency";
import { useTranslation } from "@/lib/i18n";

export interface AddressDetails {
  city?: string;
  state?: string;
  neighborhood?: string;
  postalCode?: string;
  streetAddress?: string;
  country?: string;
}

interface LocationInputProps {
  value: string;
  onChange: (address: string, lat?: number, lng?: number) => void;
  onAddressDetails?: (details: AddressDetails) => void;
  placeholder?: string;
  className?: string;
  autoDetect?: boolean;
  "data-testid"?: string;
}

interface Suggestion {
  description: string;
  place_id: string;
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

const mapContainerStyle = { height: "100%", width: "100%" };

export function LocationInput({ 
  value, 
  onChange, 
  onAddressDetails,
  placeholder = "Enter address or use GPS",
  className,
  autoDetect = false,
  "data-testid": testId
}: LocationInputProps) {
  const { t } = useTranslation();
  const { isLoaded } = useGoogleMaps();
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
  const onAddressDetailsRef = useRef(onAddressDetails);
  const autocompleteServiceRef = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  onChangeRef.current = onChange;
  onAddressDetailsRef.current = onAddressDetails;

  const extractAddressDetails = useCallback((result: google.maps.GeocoderResult): AddressDetails => {
    const components = result.address_components || [];
    const get = (type: string) => components.find(c => c.types.includes(type));
    
    return {
      city: get("locality")?.long_name || get("administrative_area_level_2")?.long_name || "",
      state: get("administrative_area_level_1")?.short_name || "",
      neighborhood: get("sublocality_level_1")?.long_name || get("sublocality")?.long_name || get("neighborhood")?.long_name || "",
      postalCode: get("postal_code")?.long_name || "",
      streetAddress: get("route")?.long_name || "",
      country: get("country")?.short_name || "",
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    if (!window.google?.maps?.places) return;
    autocompleteServiceRef.current = new google.maps.places.AutocompleteService();
    geocoderRef.current = new google.maps.Geocoder();
    const dummyDiv = document.createElement("div");
    placesServiceRef.current = new google.maps.places.PlacesService(dummyDiv);
  }, [isLoaded]);

  const reverseGeocode = useCallback(async (lat: number, lng: number): Promise<string> => {
    if (!geocoderRef.current) return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    try {
      const result = await geocoderRef.current.geocode({ location: { lat, lng } });
      if (result.results && result.results.length > 0) {
        const addr = result.results[0];
        const countryComponent = addr.address_components?.find(c => c.types.includes("country"));
        if (countryComponent) {
          setUserCountry(countryComponent.short_name.toUpperCase());
        }
        if (onAddressDetailsRef.current) {
          onAddressDetailsRef.current(extractAddressDetails(addr));
        }
        return addr.formatted_address || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      }
    } catch {}
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }, [extractAddressDetails]);

  const inferCountryFromPostalCode = useCallback((code: string): string | null => {
    const cleaned = code.replace(/[\s-]/g, "");
    if (/^\d{8}$/.test(cleaned)) return "BR";
    if (/^\d{5}$/.test(cleaned)) return "US";
    if (/^[A-Za-z]\d[A-Za-z]\s?\d[A-Za-z]\d$/.test(code.trim())) return "CA";
    if (/^\d{4}-\d{3}$/.test(code.trim()) || (/^\d{7}$/.test(cleaned) && cleaned.length === 7)) return "PT";
    if (/^[A-Za-z]{1,2}\d[A-Za-z\d]?\s?\d[A-Za-z]{2}$/.test(code.trim())) return "GB";
    if (/^\d{5}$/.test(cleaned) && cleaned.length === 5) return "DE";
    return null;
  }, []);

  const searchByPostalCode = useCallback(async () => {
    if (!postalCode.trim() || !geocoderRef.current) return;
    setIsSearchingPostal(true);
    setPostalError("");
    const inferredCountry = inferCountryFromPostalCode(postalCode.trim());
    const country = inferredCountry || userCountry || detectedCountry || "BR";

    try {
      const result = await geocoderRef.current.geocode({
        address: postalCode.trim(),
        componentRestrictions: { country: country.toLowerCase() },
      });
      if (result.results && result.results.length > 0) {
        const location = result.results[0].geometry.location;
        const lat = location.lat();
        const lng = location.lng();
        const address = result.results[0].formatted_address;
        setCoords({ lat, lng });
        setMapPosition({ lat, lng });
        onChange(address, lat, lng);
        if (onAddressDetailsRef.current) {
          const details = extractAddressDetails(result.results[0]);
          if (!details.postalCode) details.postalCode = postalCode.trim();
          onAddressDetailsRef.current(details);
        }
        setLocationConfirmed(true);
        setIsSearchingPostal(false);
        return;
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
  }, [postalCode, userCountry, detectedCountry, onChange, extractAddressDetails, t, inferCountryFromPostalCode]);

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
          const displayName = await reverseGeocode(latitude, longitude);
          void displayName;
        }
      },
      () => {},
      { enableHighAccuracy: false, timeout: 5000 }
    );
  }, [autoDetect, value, reverseGeocode]);

  const searchAddresses = useCallback(async (query: string) => {
    if (query.length < 3 || !autocompleteServiceRef.current) {
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    try {
      const request: google.maps.places.AutocompletionRequest = {
        input: query,
        ...(userCountry ? { componentRestrictions: { country: userCountry.toLowerCase() } } : {}),
      };
      autocompleteServiceRef.current.getPlacePredictions(request, (predictions, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
          setSuggestions(predictions.map(p => ({ description: p.description, place_id: p.place_id })));
          setShowSuggestions(predictions.length > 0);
        } else {
          setSuggestions([]);
        }
        setIsSearching(false);
      });
    } catch {
      setSuggestions([]);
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
    if (!placesServiceRef.current) return;

    placesServiceRef.current.getDetails(
      { placeId: suggestion.place_id, fields: ["geometry", "formatted_address", "address_components"] },
      (place, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && place?.geometry?.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          const address = place.formatted_address || suggestion.description;
          setCoords({ lat, lng });
          setMapPosition({ lat, lng });
          setLocationConfirmed(true);
          onChange(address, lat, lng);
          if (onAddressDetailsRef.current && place.address_components) {
            onAddressDetailsRef.current(extractAddressDetails({ address_components: place.address_components } as google.maps.GeocoderResult));
          }
        } else {
          onChange(suggestion.description);
        }
        setShowSuggestions(false);
        setSuggestions([]);
      }
    );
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

  const handleMapClick = async (e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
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
              onChange={(e) => {
                const val = e.target.value;
                const country = userCountry || detectedCountry || "BR";
                if (country === "BR" || country === "PT") {
                  const digits = val.replace(/\D/g, "").slice(0, 8);
                  const formatted = digits.length > 5 ? digits.slice(0, 5) + "-" + digits.slice(5) : digits;
                  setPostalCode(formatted);
                } else {
                  setPostalCode(val);
                }
                setPostalError("");
              }}
              maxLength={(userCountry || detectedCountry || "BR") === "BR" ? 9 : undefined}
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
                      {suggestion.description}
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
            <DialogContent className="sm:max-w-[600px] p-0 overflow-visible">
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
                {isLoaded ? (
                  <GoogleMap
                    mapContainerStyle={mapContainerStyle}
                    center={mapPosition}
                    zoom={13}
                    onClick={handleMapClick}
                    options={{
                      streetViewControl: false,
                      mapTypeControl: false,
                      fullscreenControl: false,
                    }}
                  >
                    {coords && (
                      <Marker position={{ lat: coords.lat, lng: coords.lng }} />
                    )}
                  </GoogleMap>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                )}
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
