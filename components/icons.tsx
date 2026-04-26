import type { ReactNode } from "react";

type IconProps = {
  className?: string;
};

function wrap(paths: ReactNode, className?: string) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      {paths}
    </svg>
  );
}

export function RiderIcon({ className }: IconProps) {
  return wrap(
    <>
      <circle cx="12" cy="6.4" r="2.8" />
      <path d="M7 20.2v-3.1l2.8-3.1 2.3 1.3 4.2.5" />
      <path d="m11.5 10.4-1.7 3.6" />
      <path d="M14.6 11.2 18 14l2 4.6" />
    </>,
    className
  );
}

export function BikeIcon({ className }: IconProps) {
  return wrap(
    <>
      <circle cx="6.5" cy="17" r="3.2" />
      <circle cx="17.5" cy="17" r="3.2" />
      <path d="M9.7 17h3.4l2.2-4.5h-4.1l-1.7 2.3" />
      <path d="M12.5 9.5h2.8l2.2 2.9" />
      <path d="M9.6 11.2h4.2" />
    </>,
    className
  );
}

export function FuelIcon({ className }: IconProps) {
  return wrap(
    <>
      <path d="M8 20V6.5A2.5 2.5 0 0 1 10.5 4H16a2 2 0 0 1 2 2v14" />
      <path d="M8 20h10" />
      <path d="M8 10.5h6" />
      <path d="m18 8 2-2v9a2 2 0 1 1-4 0v-3" />
    </>,
    className
  );
}

export function FuelPlusIcon({ className }: IconProps) {
  return wrap(
    <>
      <path d="M7.5 20V6.5A2.5 2.5 0 0 1 10 4h5.5a2 2 0 0 1 2 2v14" />
      <path d="M7.5 20H17" />
      <path d="M7.5 10.5h5.8" />
      <path d="m17.5 8 2-2v8.2a2 2 0 1 1-4 0V11" />
      <path d="M4.5 14.5v5" />
      <path d="M2 17h5" />
    </>,
    className
  );
}

export function CoinIcon({ className }: IconProps) {
  return wrap(
    <>
      <ellipse cx="12" cy="12" rx="7" ry="9" />
      <path d="M9.8 9.5c.4-1 1.4-1.7 2.9-1.7 1.8 0 3 1 3 2.4 0 3.2-5 1.9-5 4.7 0 1.2 1 2.1 2.7 2.1 1.5 0 2.7-.7 3.2-1.8" />
    </>,
    className
  );
}

export function TemplateIcon({ className }: IconProps) {
  return wrap(
    <>
      <rect x="5" y="4.5" width="14" height="15" rx="2.5" />
      <path d="M8.5 9h7" />
      <path d="M8.5 13h7" />
      <path d="M8.5 17h4.2" />
    </>,
    className
  );
}

export function GaugeIcon({ className }: IconProps) {
  return wrap(
    <>
      <path d="M5 16a7 7 0 1 1 14 0" />
      <path d="M12 13.5 16.5 9" />
      <path d="M12 16v.2" />
    </>,
    className
  );
}

export function EditIcon({ className }: IconProps) {
  return wrap(
    <>
      <path d="M4 20h4.2l9.9-9.9a1.9 1.9 0 0 0 0-2.7l-1.5-1.5a1.9 1.9 0 0 0-2.7 0L4 15.8V20Z" />
      <path d="m12.9 6.1 5 5" />
    </>,
    className
  );
}
