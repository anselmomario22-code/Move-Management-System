import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { insertMoveSchema, type InsertMove } from "@shared/schema";
import { z } from "zod";

type MovesFilter = z.infer<typeof api.moves.list.input>;

export function useMoves(filters?: MovesFilter) {
  return useQuery({
    queryKey: [api.moves.list.path, filters],
    queryFn: async () => {
      const url = new URL(window.location.origin + api.moves.list.path);
      if (filters?.status) url.searchParams.set("status", filters.status);
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch moves");
      return api.moves.list.responses[200].parse(await res.json());
    },
    refetchInterval: 15000,
    staleTime: 5000,
  });
}

export function useMove(id: number) {
  return useQuery({
    queryKey: [api.moves.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.moves.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch move details");
      return api.moves.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateMove() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertMove) => {
      const body: any = { ...data };
      if (body.scheduledDate instanceof Date) {
        body.scheduledDate = body.scheduledDate.toISOString();
      }
      const res = await fetch(api.moves.create.path, {
        method: api.moves.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to create move");
      }
      return api.moves.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.moves.list.path], exact: false });
    },
  });
}

export function useAvailableJobs(driverLocation: { lat: number; lng: number } | null) {
  return useQuery({
    queryKey: ['/api/moves/available', driverLocation?.lat, driverLocation?.lng],
    queryFn: async () => {
      const url = new URL(window.location.origin + '/api/moves/available');
      if (driverLocation) {
        url.searchParams.set('lat', String(driverLocation.lat));
        url.searchParams.set('lng', String(driverLocation.lng));
      }
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch available jobs");
      return res.json();
    },
    refetchInterval: 15000,
    staleTime: 5000,
  });
}

export function useAcceptMove() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.moves.accept.path, { id });
      const res = await fetch(url, {
        method: api.moves.accept.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to accept move");
      return api.moves.accept.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.moves.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.moves.get.path] });
    },
  });
}

export function useUpdateMoveStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: 'in_progress' | 'completed' | 'cancelled' }) => {
      const url = buildUrl(api.moves.updateStatus.path, { id });
      const validated = api.moves.updateStatus.input.parse({ status });
      const res = await fetch(url, {
        method: api.moves.updateStatus.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update status");
      return api.moves.updateStatus.responses[200].parse(await res.json());
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.moves.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.moves.get.path, variables.id] });
    },
  });
}
