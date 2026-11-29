import {
  BookOpen,
  CalendarClock,
  Footprints,
  Home,
  LayoutDashboard,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  title: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Overview",
    mobileLabel: "Home",
    title: "Air Quality Overview",
    icon: LayoutDashboard,
  },
  {
    href: "/forecast",
    label: "Forecast",
    mobileLabel: "Forecast",
    title: "24-Hour & 5-Day Forecast",
    icon: CalendarClock,
  },
  {
    href: "/planner",
    label: "Action Plan",
    mobileLabel: "Planner",
    title: "Daily Air Action Planner",
    icon: Footprints,
  },
  {
    href: "/indoor",
    label: "Indoor Coach",
    mobileLabel: "Indoor",
    title: "Indoor Air Coach",
    icon: Home,
  },
  {
    href: "/impact",
    label: "Science & Impact",
    mobileLabel: "Impact",
    title: "Winter Smog & Community Impact",
    icon: BookOpen,
  },
];
