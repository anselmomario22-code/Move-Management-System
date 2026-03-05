import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";

const GOOGLE_MAPS_LIBRARIES = ["places"];

let googleMapsLoadPromise: Promise<void> | null = null;
let googleMapsLoaded = false;
let googleMapsLoadError: Error | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (googleMapsLoaded) return Promise.resolve();
  if (googleMapsLoadPromise) return googleMapsLoadPromise;

  googleMapsLoadPromise = new Promise<void>((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));

    const existingScript = document.getElementById("google-maps-script");
    if (existingScript) {
      if ((window as any).google?.maps) {
        googleMapsLoaded = true;
        resolve();
        return;
      }
      existingScript.addEventListener("load", () => {
        googleMapsLoaded = true;
        resolve();
      });
      existingScript.addEventListener("error", (e) => {
        googleMapsLoadError = new Error("Failed to load Google Maps");
        reject(googleMapsLoadError);
      });
      return;
    }

    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=${GOOGLE_MAPS_LIBRARIES.join(",")}&loading=async`;
    script.async = true;
    script.defer = true;

    script.addEventListener("load", () => {
      const waitForPlaces = () => {
        if ((window as any).google?.maps?.places) {
          googleMapsLoaded = true;
          resolve();
        } else {
          setTimeout(waitForPlaces, 50);
        }
      };
      waitForPlaces();
    });

    script.addEventListener("error", () => {
      googleMapsLoadError = new Error("Failed to load Google Maps script");
      reject(googleMapsLoadError);
    });

    document.head.appendChild(script);
  });

  return googleMapsLoadPromise;
}

export function useGoogleMapsKey() {
  return useQuery<{ apiKey: string }>({
    queryKey: ["/api/config/google-maps"],
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export function useGoogleMaps() {
  const { data, isLoading: isKeyLoading } = useGoogleMapsKey();
  const apiKey = data?.apiKey || "";
  const [isLoaded, setIsLoaded] = useState(googleMapsLoaded);
  const [loadError, setLoadError] = useState<Error | null>(googleMapsLoadError);

  useEffect(() => {
    if (!apiKey || googleMapsLoaded) {
      if (googleMapsLoaded) setIsLoaded(true);
      return;
    }

    loadGoogleMapsScript(apiKey)
      .then(() => setIsLoaded(true))
      .catch((err) => setLoadError(err));
  }, [apiKey]);

  return {
    isLoaded: isLoaded && !!apiKey,
    isLoading: isKeyLoading || (!isLoaded && !!apiKey),
    loadError,
    apiKey,
  };
}
