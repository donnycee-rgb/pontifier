// The Pontifex mark, served from /favicon.svg so the app icon and the in-app logo are the same file
export function BrandMark({ size = 32, className = "" }) {
  return (
    <img
      src="/favicon.svg"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={`brand-mark ${className}`.trim()}
      decoding="async"
    />
  );
}
