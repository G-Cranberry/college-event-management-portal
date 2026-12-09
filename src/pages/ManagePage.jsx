import { useNavigate } from "react-router-dom";
import { usePortal } from "../context/PortalContext";

export function ManagePage() {
  const { events, isOwnEvent, eventRegistry, openModal } = usePortal();
  const navigate = useNavigate();

  const mine = events.filter(isOwnEvent);
  const regs = mine.flatMap((e) => eventRegistry(e.id));
  const capacity = mine.reduce((sum, e) => sum + e.seats, 0);

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">ORGANIZER DASHBOARD</p>
          <h1>
            Manage
            <br />
            <span>your events.</span>
          </h1>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => openModal("manageExcel", { eventId: "all" })}
          >
            Live Excel Sheet
          </button>
          <button type="button" className="btn btn-dark" onClick={() => navigate("/create")}>
            Create new event +
          </button>
        </div>
      </div>

      {!mine.length ? (
        <div className="soft-card empty-card">
          <p className="eyebrow">NOTHING TO MANAGE YET</p>
          <h3>Events you create will appear here.</h3>
          <button type="button" className="btn btn-dark" onClick={() => navigate("/create")}>
            Create an event ↗
          </button>
        </div>
      ) : (
        <>
          <div className="dashboard-cards">
            <div className="dashboard-card">
              <span>Total events</span>
              <strong>{mine.length}</strong>
            </div>
            <div className="dashboard-card">
              <span>Registrations</span>
              <strong>{regs.length}</strong>
            </div>
            <div className="dashboard-card">
              <span>Checked in</span>
              <strong>{regs.filter((r) => r.attended).length}</strong>
            </div>
            <div className="dashboard-card">
              <span>Fill rate</span>
              <strong>{capacity ? Math.round((regs.length / capacity) * 100) : 0}%</strong>
            </div>
          </div>

          <div className="section-label">EVENT CONTROL CENTRE</div>
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date</th>
                  <th>Registered</th>
                  <th>Checked in</th>
                  <th>Certificates</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {mine.map((event) => {
                  const r = eventRegistry(event.id);
                  return (
                    <tr key={event.id}>
                      <td>
                        <strong>{event.title}</strong>
                        <br />
                        <span className="table-sub">
                          {event.category} · {event.venue}
                        </span>
                      </td>
                      <td>{event.date}</td>
                      <td>
                        {r.length} / {event.seats}
                      </td>
                      <td>{r.filter((x) => x.attended).length}</td>
                      <td>{r.filter((x) => x.certificate).length}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => openModal("manageParticipants", { eventId: event.id })}
                          >
                            Participants
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => openModal("manageForm", { eventId: event.id })}
                          >
                            Form
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => openModal("manageAttendance", { eventId: event.id })}
                          >
                            Attendance
                          </button>
                          <button
                            type="button"
                            className="btn btn-light"
                            onClick={() => openModal("manageCertificates", { eventId: event.id })}
                          >
                            Certificates
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => openModal("posterStudio", { eventId: event.id })}
                          >
                            Poster
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => openModal("manageExcel", { eventId: event.id })}
                          >
                            Excel
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
