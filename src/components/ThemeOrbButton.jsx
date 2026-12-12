export function ThemeOrbButton({ id = "themeToggle", className = "", theme, onToggle }) {
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      id={id}
      type="button"
      className={`theme-toggle theme-orb-btn ${isDark ? "is-dark" : "is-light"} ${className}`.trim()}
      onClick={onToggle}
      aria-label={label}
      title={label}
      data-theme-mode={isDark ? "dark" : "light"}
    >
      <span className="theme-orb-aura" aria-hidden="true" />
      <span className="theme-orb-ring" aria-hidden="true" />
      <span className="theme-orb-core" aria-hidden="true">
        <span className="theme-orb-mist" />
        <span className="theme-orb-spec" />
      </span>
      <svg
        className="theme-orb-stand"
        viewBox="0 0 48 26"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${id}-metal`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.96" />
            <stop offset="48%" stopColor="currentColor" stopOpacity="0.62" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        {/* Outer baroque clawed cradle prongs hugging the crystal sphere */}
        <path
          d="M11 2.2C10.4 6.2 12.2 10.6 15.8 12.4L9.2 21.8C8.4 23 9.3 24.4 10.8 24.4H14.6C15.5 24.4 16.2 23.7 16.5 22.8L18.4 17.5C20.2 18.4 22 18.9 24 18.9C26 18.9 27.8 18.4 29.6 17.5L31.5 22.8C31.8 23.7 32.5 24.4 33.4 24.4H37.2C38.7 24.4 39.6 23 38.8 21.8L32.2 12.4C35.8 10.6 37.6 6.2 37 2.2C35.5 5.6 33.2 8.2 29.8 9.8C28 10.7 26.1 11.1 24 11.1C21.9 11.1 20 10.7 18.2 9.8C14.8 8.2 12.5 5.6 11 2.2Z"
          fill={`url(#${id}-metal)`}
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Front center prong & filigree diamond ornament */}
        <path
          d="M24 5.2C22.4 8.2 20.6 10.4 19 11.6L21.2 21.5L24 23.8L26.8 21.5L29 11.6C27.4 10.4 25.6 8.2 24 5.2Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
        <path
          d="M15.2 14.2C17.2 13.6 19.2 14.8 19.6 16.6M32.8 14.2C30.8 13.6 28.8 14.8 28.4 16.6"
          stroke="#150d26"
          strokeOpacity="0.45"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <circle cx="24" cy="15.2" r="1.4" fill="#150d26" fillOpacity="0.42" />
      </svg>
      <span className="sr-only">{isDark ? "Light" : "Dark"}</span>
    </button>
  );
}
