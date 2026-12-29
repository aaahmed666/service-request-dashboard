import { COLOR, DESTINATION_COLOR, PICKUP_COLOR } from "@/lib/constants";

/** One long trip behind the sign-in form. Decoration only, so small screens leave it out. */
export function RouteBackdrop() {
  return (
    <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" className="absolute inset-0 -z-1 size-full max-md:hidden">
      <g stroke={COLOR.ink} strokeOpacity={0.06} strokeWidth={14}>
        <path d="M-20 640H1460M260-20V920M-20 140H1460M1180-20V920M-20 330H260M1180 330H1460M260 330L60 530V920M1180 640L1380 840V920M620 140V-20M820 640V920" />
      </g>
      <path d="M120 640H260V140H1180V330H1320" stroke={COLOR.blue} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 14" />
      <circle cx="120" cy="640" r="13" fill={PICKUP_COLOR} stroke={COLOR.white} strokeWidth={4} />
      <circle cx="1320" cy="330" r="13" fill={DESTINATION_COLOR} stroke={COLOR.white} strokeWidth={4} />
    </svg>
  );
}
