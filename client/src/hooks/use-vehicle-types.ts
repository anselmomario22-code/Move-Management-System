import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useVehicleTypes() {
  return useQuery({
    queryKey: [api.vehicleTypes.list.path],
    queryFn: async () => {
      const res = await fetch(api.vehicleTypes.list.path);
      if (!res.ok) throw new Error("Failed to fetch vehicle types");
      return api.vehicleTypes.list.responses[200].parse(await res.json());
    },
  });
}

export function useCalculatePrice() {
  return async (data: { vehicleTypeId: number; distanceKm?: number; requiresHelper?: boolean }) => {
    const res = await fetch(api.moves.calculatePrice.path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to calculate price");
    return api.moves.calculatePrice.responses[200].parse(await res.json());
  };
}
