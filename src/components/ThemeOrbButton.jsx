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
        viewBox="0 0 36 14"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M9 2.5C11.5 5.5 14.5 6.5 18 6.5C21.5 6.5 24.5 5.5 27 2.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M11 5.2L7.5 12.2M25 5.2L28.5 12.2M18 6.5V12.5M6 12.5H30"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="9.2" r="1.3" fill="currentColor" />
      </svg>
      <span className="sr-only">{isDark ? "Light" : "Dark"}</span>
    </button>
  );
}
