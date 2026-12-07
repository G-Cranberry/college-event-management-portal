import { usePortal } from "../context/PortalContext";

export function CertificatesPage() {
  const { certificates, openModal } = usePortal();

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">ACHIEVEMENTS</p>
          <h1>
            Your
            <br />
            <span>certificates.</span>
          </h1>
        </div>
        <p>Certificates issued by event organizers after you were checked in appear here.</p>
      </div>

      <div className="certificate-list">
        {certificates.length > 0 ? (
          certificates.map((c) => (
            <article key={c.passNo} className="soft-card certificate">
              <div className="certificate-icon">✦</div>
              <div>
                <h3>{c.event}</h3>
                <p>
                  {c.type} · {c.date}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => openModal("certificatePreview", { eventId: c.eventId })}
              >
                View
              </button>
            </article>
          ))
        ) : (
          <div className="soft-card empty-card">
            <p className="eyebrow">NO CERTIFICATES YET</p>
            <h3>Attend an event to earn one.</h3>
          </div>
        )}
      </div>
    </section>
  );
}
