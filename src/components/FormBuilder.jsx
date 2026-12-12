import { useRef } from "react";
import { FIELD_TYPES, MAX_FORM_FIELDS } from "../data/defaults";

export function FormBuilder({ fields, mode, onChange }) {
  const listRef = useRef(null);
  const isTeam = mode === "team";

  const updateField = (index, key, value) => {
    const next = fields.map((f, i) => {
      if (i !== index || f.locked) return f;
      if (key === "options") {
        return {
          ...f,
          options: String(value)
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean)
        };
      }
      const updated = { ...f, [key]: value };
      if (key === "type" && value === "select" && !(updated.options || []).length) {
        updated.options = ["Option 1", "Option 2"];
      }
      return updated;
    });
    onChange(next);
  };

  const addField = () => {
    if (fields.length >= MAX_FORM_FIELDS) return;
    const next = [
      ...fields,
      {
        id: "f" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
        label: "",
        type: "text",
        required: false
      }
    ];
    onChange(next);
    setTimeout(() => {
      const inputs = listRef.current?.querySelectorAll(".fb-label");
      inputs?.[inputs.length - 1]?.focus();
    }, 0);
  };

  const removeField = (index) => {
    if (fields[index]?.locked) return;
    onChange(fields.filter((_, i) => i !== index));
  };

  const moveField = (index, dir) => {
    const j = index + dir;
    if (fields[index]?.locked || j < 2 || j >= fields.length) return;
    const next = [...fields];
    [next[index], next[j]] = [next[j], next[index]];
    onChange(next);
  };

  return (
    <div id="formBuilderBox" data-mode={isTeam ? "team" : "individual"}>
      <p className="fb-hint">
        {isTeam
          ? "Fields every team member fills in. Name and Email are always required (*); mark other important fields as Required."
          : "Fields every participant fills in. Name and Email are always required (*); mark other important fields as Required."}
      </p>
      <div className="fb-list" ref={listRef}>
        {fields.map((f, i) => (
          <div key={f.id} className={`fb-row ${f.locked ? "is-locked" : ""}`}>
            <input
              className="fb-label"
              value={f.label}
              readOnly={!!f.locked}
              maxLength={60}
              placeholder="Field label"
              aria-label="Field label"
              onChange={(e) => updateField(i, "label", e.target.value)}
            />
            <select
              className="fb-type"
              disabled={!!f.locked}
              aria-label="Field type"
              value={f.type}
              onChange={(e) => updateField(i, "type", e.target.value)}
            >
              {Object.entries(FIELD_TYPES).map(([k, name]) => (
                <option key={k} value={k}>
                  {name}
                </option>
              ))}
            </select>
            <label className="fb-req">
              <input
                type="checkbox"
                checked={!!f.required}
                disabled={!!f.locked}
                onChange={(e) => updateField(i, "required", e.target.checked)}
              />
              Important *
            </label>
            <div className="fb-tools">
              {f.locked ? (
                <span className="fb-lock">Always asked</span>
              ) : (
                <>
                  <button
                    type="button"
                    className="fb-icon"
                    title="Move up"
                    disabled={i <= 2}
                    onClick={() => moveField(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="fb-icon"
                    title="Move down"
                    disabled={i === fields.length - 1}
                    onClick={() => moveField(i, 1)}
                  >
                    ↓
                  </button>
                  <button type="button" className="fb-remove" onClick={() => removeField(i)}>
                    Remove
                  </button>
                </>
              )}
            </div>
            {f.type === "select" && (
              <input
                className="fb-options"
                defaultValue={(f.options || []).join(", ")}
                placeholder="Options, separated by commas (e.g. S, M, L)"
                aria-label="Dropdown options"
                onChange={(e) => updateField(i, "options", e.target.value)}
              />
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-outline fb-add"
        disabled={fields.length >= MAX_FORM_FIELDS}
        onClick={addField}
      >
        + Add field
      </button>
    </div>
  );
}
