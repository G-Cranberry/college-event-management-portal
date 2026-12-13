import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DatePickerField } from "../components/DatePickerField";
import { FormBuilder } from "../components/FormBuilder";
import { defaultFormFields } from "../data/defaults";
import { usePortal } from "../context/PortalContext";
import { startOfToday } from "../utils/dates";

export function CreateEventPage() {
  const { publishEvent, showToast } = usePortal();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Technical");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [seats, setSeats] = useState("");
  const [registrationMode, setRegistrationMode] = useState("individual");
  const [teamRange, setTeamRange] = useState("2-4");
  const [description, setDescription] = useState("");
  const [formFields, setFormFields] = useState(() => defaultFormFields("individual"));
  const [builderDirty, setBuilderDirty] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleModeChange = (nextMode) => {
    setRegistrationMode(nextMode);
    if (!builderDirty) {
      setFormFields(defaultFormFields(nextMode));
    }
  };

  const handleFieldsChange = (next) => {
    setBuilderDirty(true);
    setFormFields(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const names = new Set();
    for (const f of formFields) {
      if (!String(f.label || "").trim()) {
        showToast("Every form field needs a label. Fill it in or remove the field.");
        return;
      }
      const key = f.label.trim().toLowerCase();
      if (names.has(key)) {
        showToast(`Two fields are both called "${f.label.trim()}". Give each field its own label.`);
        return;
      }
      names.add(key);
      if (f.type === "select" && (f.options || []).filter(Boolean).length < 2) {
        showToast(`"${f.label.trim()}" needs at least two dropdown options.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const ok = await publishEvent({
        title,
        category,
        date,
        time,
        venue,
        seats,
        registrationMode,
        teamRange,
        description,
        formFields
      });
      if (ok) navigate("/manage");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">ORGANISER STUDIO</p>
          <h1>
            Create
            <br />
            <span>an event.</span>
          </h1>
        </div>
        <p>Publish a clean event listing with everything attendees need to know before they register.</p>
      </div>

      <div className="form-shell">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="newTitle">Event name <em className="req-mark">*</em></label>
              <input
                id="newTitle"
                required
                placeholder="e.g. Design Sprint"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="newCategory">Category <em className="req-mark">*</em></label>
              <select id="newCategory" required value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Technical">Technical</option>
                <option value="Cultural">Cultural</option>
                <option value="Sports">Sports</option>
                <option value="Academic">Academic</option>
                <option value="Art">Art</option>
                <option value="Music">Music</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="newDate">Date <em className="req-mark">*</em></label>
              <DatePickerField id="newDate" required minDate={startOfToday()} value={date} onChange={setDate} />
            </div>

            <div className="form-field">
              <label htmlFor="newTime">Time <em className="req-mark">*</em></label>
              <input
                id="newTime"
                required
                placeholder="05:00 PM"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="newVenue">Venue <em className="req-mark">*</em></label>
              <input
                id="newVenue"
                required
                placeholder="Main Auditorium"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="newSeats">Participant limit <em className="req-mark">*</em></label>
              <input
                id="newSeats"
                type="number"
                min="1"
                required
                placeholder="200"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="newRegistrationMode">Registration type <em className="req-mark">*</em></label>
              <select
                id="newRegistrationMode"
                value={registrationMode}
                onChange={(e) => handleModeChange(e.target.value)}
              >
                <option value="individual">Individual</option>
                <option value="team">Team</option>
              </select>
            </div>

            {registrationMode === "team" && (
              <div className="form-field">
                <label htmlFor="newTeamRange">Team size <em className="req-mark">*</em></label>
                <input
                  id="newTeamRange"
                  placeholder="2-4"
                  value={teamRange}
                  onChange={(e) => setTeamRange(e.target.value)}
                />
              </div>
            )}

            <div className="form-field full">
              <label htmlFor="newDescription">Description <em className="req-mark">*</em></label>
              <textarea
                id="newDescription"
                required
                placeholder="Tell students what makes this event worth attending..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-field full fb-section">
              <label>Registration form</label>
              <FormBuilder fields={formFields} mode={registrationMode} onChange={handleFieldsChange} />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-dark" disabled={submitting}>
              {submitting ? "Publishing..." : "Publish event ↗"}
            </button>
            <button type="button" className="btn btn-light" onClick={() => navigate("/manage")}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
