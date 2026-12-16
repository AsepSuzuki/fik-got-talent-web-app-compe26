/**
 * Sibermula brand mark: mini terminal window matching assets/icon-sibermula.svg
 * (rounded tile, header band with traffic-light dots, teal `>_` glyph).
 * Locals keep the header wordmark `>_ sibermula` visually tied to the favicon.
 */
export function BrandIcon({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      className={className}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <rect
        x="56"
        y="56"
        width="912"
        height="912"
        rx="118"
        fill="#141B1E"
        stroke="#2D3437"
        strokeWidth="3"
      />
      <path
        d="M56 274 L56 174 Q56 56 174 56 L850 56 Q968 56 968 174 L968 274 Z"
        fill="#232A2D"
      />
      <rect x="56" y="271" width="912" height="3" fill="#2D3437" />
      <circle cx="152" cy="165" r="37" fill="#E57474" />
      <circle cx="240" cy="165" r="37" fill="#E5C76B" />
      <circle cx="328" cy="165" r="37" fill="#8CCF7E" />
      <polyline
        points="252,442 472,610 252,778"
        fill="none"
        stroke="#6CBFBF"
        strokeWidth="66"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="548" y="706" width="252" height="74" rx="20" fill="#6CBFBF" />
    </svg>
  );
}
