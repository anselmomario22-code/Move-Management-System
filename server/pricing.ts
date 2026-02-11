import type { PricingRule, PriceBreakdown } from "@shared/schema";

export interface PricingInput {
  distanceKm: number;
  durationMin: number;
  helpersCount?: number;
  floorsCount?: number;
  extraStopsCount?: number;
  waitingMinutes?: number;
  scheduledTime?: Date;
}

function isPeakHour(date: Date): boolean {
  const hour = date.getHours();
  return (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19);
}

function isNightTime(date: Date): boolean {
  const hour = date.getHours();
  return hour >= 22 || hour < 6;
}

export function calculatePrice(rule: PricingRule, input: PricingInput): PriceBreakdown {
  const baseFare = rule.baseFare;
  const distanceCost = Math.round(input.distanceKm * rule.perKm);
  const timeCost = Math.round(input.durationMin * rule.perMin);
  
  const helpersCount = input.helpersCount || 0;
  const helpersCost = helpersCount * (rule.helpersFeeEach || 0);
  
  const floorsCount = input.floorsCount || 0;
  const stairsCost = floorsCount * (rule.stairsFeePerFloor || 0);
  
  const extraStopsCount = input.extraStopsCount || 0;
  const extraStopsCost = extraStopsCount * (rule.extraStopFee || 0);
  
  const waitingMinutes = input.waitingMinutes || 0;
  const gracePeriod = rule.gracePeriodMinutes || 10;
  const billableWaiting = Math.max(0, waitingMinutes - gracePeriod);
  const waitingCost = Math.ceil(billableWaiting / 10) * (rule.waitingFeePer10min || 0);
  
  const addOnsTotal = helpersCost + stairsCost + extraStopsCost + waitingCost;
  
  let subtotal = baseFare + distanceCost + timeCost + addOnsTotal;
  
  const minFare = rule.minFare || 0;
  const minFareApplied = subtotal < minFare;
  if (minFareApplied) {
    subtotal = minFare;
  }
  
  const scheduledTime = input.scheduledTime || new Date();
  const peakMultiplier = isPeakHour(scheduledTime) ? (rule.peakMultiplier || 1.0) : 1.0;
  const nightMultiplier = isNightTime(scheduledTime) ? (rule.nightMultiplier || 1.0) : 1.0;
  
  const total = Math.round(subtotal * peakMultiplier * nightMultiplier);
  
  return {
    baseFare,
    distanceCost,
    timeCost,
    helpersCost,
    helperFeeEach: rule.helpersFeeEach || 0,
    helpersCount,
    stairsCost,
    extraStopsCost: extraStopsCost,
    waitingCost,
    subtotal,
    peakMultiplier,
    nightMultiplier,
    total,
    currency: rule.currency,
    minFareApplied,
  };
}
