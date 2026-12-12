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
        <span className="theme-orb-spec" />
      </span>
      <span className="sr-only">{isDark ? "Light" : "Dark"}</span>
    </button>
  );
}
