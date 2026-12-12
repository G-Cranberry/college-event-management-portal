import { useEffect, useMemo, useRef, useState } from "react";
import { formatEventDate, parseEventDate, startOfToday, toISODate } from "../utils/dates";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

export function DatePickerField({ id, value, minDate, required = false, onChange }) {
  const wrapRef = useRef(null);
  const minDay = useMemo(() => minDate || startOfToday(), [minDate]);
  const parsed = useMemo(() => parseEventDate(value), [value]);

  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    const base = parsed || minDay;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  useEffect(() => {
    if (parsed) {
      setViewDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
  }, [parsed]);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const selectedIso = parsed ? toISODate(parsed) : "";
  const todayIso = toISODate(startOfToday());

  const stepMonth = (delta) => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const selectDate = (day) => {
    if (!day || day < minDay) return;
    onChange(toISODate(day));
    setOpen(false);
  };

  return (
    <div className={`date-picker-wrap${open ? " is-open" : ""}`} ref={wrapRef}>
      <div className="date-picker-input-box">
        <input
          id={id}
          type="text"
          readOnly
          required={required}
          value={parsed ? formatEventDate(parsed) : ""}
          placeholder="Select event date"
          className="date-picker-display"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
            }
          }}
        />
        <button
          type="button"
          className="date-picker-btn"
          aria-label="Open calendar"
          onClick={() => setOpen((prev) => !prev)}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="17" rx="3" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </button>
      </div>

      {open && (
        <div className="date-popover" role="dialog" aria-label="Choose event date">
          <div className="date-popover-head">
            <button type="button" className="date-nav-btn" onClick={() => stepMonth(-1)} aria-label="Previous month">
              ‹
            </button>
            <strong>
              {MONTHS[month]} {year}
            </strong>
            <button type="button" className="date-nav-btn" onClick={() => stepMonth(1)} aria-label="Next month">
              ›
            </button>
          </div>

          <div className="date-weekdays" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="date-grid">
            {cells.map((day, i) => {
              if (!day) return <span key={`blank-${i}`} className="date-blank" />;
              const iso = toISODate(day);
              const disabled = day < minDay;
              const isSelected = iso === selectedIso;
              const isToday = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  className={`date-day${isSelected ? " selected" : ""}${isToday ? " today" : ""}`}
                  onClick={() => selectDate(day)}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>

          <div className="date-popover-foot">
            <button
              type="button"
              className="date-foot-link"
              onClick={() => {
                const t = startOfToday();
                setViewDate(new Date(t.getFullYear(), t.getMonth(), 1));
                selectDate(t);
              }}
            >
              Today
            </button>
            <button type="button" className="date-foot-link" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
