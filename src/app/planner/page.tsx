"use client";

import { useAirAware } from "@/components/AirAwareProvider";
import { DailyActionPlanner } from "@/components/DailyActionPlanner";

export default function PlannerPage() {
  const { summary, scale } = useAirAware();

  return <DailyActionPlanner summary={summary} scale={scale} />;
}
