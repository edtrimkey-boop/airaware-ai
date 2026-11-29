"use client";

import { useAirAware } from "@/components/AirAwareProvider";
import { ForecastSection } from "@/components/ForecastSection";

export default function ForecastPage() {
  const { summary, scale, isLoading } = useAirAware();

  return (
    <ForecastSection
      summary={summary}
      scale={scale}
      isLoading={isLoading}
    />
  );
}
