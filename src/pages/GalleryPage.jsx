import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { readFileAsDataURL } from "../services/promisesService";
import { downloadEventPosterSVG } from "../utils/certificates";

export function GalleryPage() {
  const { uid, displayName, isOrganiser } = useAuth();
  const {
    galleryEvents,
    galleryItems,
    selectedGalleryEventId,
    selectGalleryEvent,
    addGalleryPhotos,
    deleteGalleryPhoto,
    isOwnEvent,
    showToast
  } = usePortal();
  const navigate = useNavigate();
  const uploadInputRef = useRef(null);

  const selectedEvent = selectedGalleryEventId
    ? galleryEvents.find((ev) => ev.id === selectedGalleryEventId) || null
    : null;

  const canDeletePhoto = (item, event) => {
    if (item.demo) return false;
    return !item.uid || item.uid === uid || isOwnEvent(event);
  };

  const handleUpload = async (e, eventId) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const targetEvent = galleryEvents.find((item) => item.id === Number(eventId));
    if (!targetEvent) {
      showToast("You can only add photos to your own events.");
      return;
    }

    const pending = files.filter((file) => file.type.startsWith("image/"));
    if (!pending.length) {
      showToast("Please choose an image file.");
      return;
    }

    const validFiles = pending.filter((file) => {
      if (file.size > 1500000) {
        showToast("Please keep images under 1.5 MB for this local demo.");
        return false;
      }
      return true;
    });
    if (!validFiles.length) return;

    try {
      const results = await Promise.all(
        validFiles.map(async (file, index) => {
          const src = await readFileAsDataURL(file);
          return {
            id: `upload-${Date.now()}-${index}`,
            eventId: targetEvent.id,
            src,
            title: file.name.replace(/\.[^/.]+$/, ""),
            caption: `${targetEvent.title} · Team upload`,
            teamMember: displayName || "Campusly member",
            uid,
            demo: false
          };
        })
      );
      addGalleryPhotos(results);
    } catch {
      showToast("Could not read one of the selected photos.");
    }
  };

  const handleDownloadImage = (item) => {
    if (item.src.startsWith("data:")) {
      const link = document.createElement("a");
      link.href = item.src;
      link.download = `${(item.title || "campusly-photo").replace(/\s+/g, "-").toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast("Photo download started.");
    } else {
      window.open(item.src, "_blank", "noopener");
      showToast("Demo photo opened in a new tab.");
    }
  };

  if (selectedEvent) {
    const photos = galleryItems.filter((item) => Number(item.eventId) === Number(selectedEvent.id));

    return (
      <section className="page gallery-page gallery-album-page">
        <div className="gallery-album-top">
          <button type="button" className="btn btn-outline" onClick={() => selectGalleryEvent(null)}>
            ← All events
          </button>
          <div className="gallery-album-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                downloadEventPosterSVG(selectedEvent);
                showToast("Event poster downloaded.");
              }}
            >
              Download poster
            </button>
            <button
              type="button"
              className="btn btn-dark upload-photo-btn"
              onClick={() => uploadInputRef.current?.click()}
            >
              Upload team photo
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => handleUpload(e, selectedEvent.id)}
            />
          </div>
        </div>

        <div className="gallery-event-hero">
          <div className="gallery-event-hero-image">
            <img
              src={selectedEvent.image}
              alt={selectedEvent.title}
              onError={(e) => {
                e.currentTarget.style.opacity = "0.2";
              }}
            />
          </div>
          <div className="gallery-event-hero-copy">
            <p className="eyebrow">
              {selectedEvent.category} · {selectedEvent.organiser}
            </p>
            <h1>{selectedEvent.title}</h1>
            <p>{selectedEvent.description}</p>
            <div className="gallery-event-meta">
              <span>{selectedEvent.date}</span>
              <span>{selectedEvent.time}</span>
              <span>{selectedEvent.venue}</span>
            </div>
            <div className="gallery-event-team-note">
              <strong>{photos.length}</strong>
              <span>{photos.length === 1 ? "photo" : "photos"} shared by the event/team members</span>
            </div>
          </div>
        </div>

        <div className="gallery-album-heading">
          <div>
            <p className="eyebrow">EVENT ALBUM</p>
            <h2>
              What happened at <span>{selectedEvent.title}</span>
            </h2>
          </div>
          <p>Photos uploaded for this event stay linked to this album in the local demo.</p>
        </div>

        <div className="gallery-grid gallery-album-grid">
          {photos.length ? (
            photos.map((item, index) => (
              <article key={item.id} className={`gallery-card ${index % 3 === 1 ? "gallery-card-tall" : ""}`}>
                <div className="gallery-image-wrap">
                  <img src={item.src} alt={item.title} loading="lazy" />
                  <div className="gallery-overlay">
                    <span>{item.caption || "Campusly moment"}</span>
                  </div>
                </div>
                <div className="gallery-info">
                  <div>
                    <small>{item.demo ? "TEAM MOMENT" : "UPLOADED BY TEAM MEMBER"}</small>
                    <h3>{item.title || "Campus moment"}</h3>
                    <p className="gallery-uploader">Uploaded by {item.teamMember || "Team member"}</p>
                  </div>
                  <div className="gallery-actions">
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => handleDownloadImage(item)}
                    >
                      Download
                    </button>
                    {canDeletePhoto(item, selectedEvent) && (
                      <button
                        type="button"
                        className="btn btn-outline btn-danger"
                        onClick={() => {
                          if (window.confirm("Delete this photo from the album? This can't be undone.")) {
                            deleteGalleryPhoto(item.id);
                          }
                        }}
                      >
                        Delete
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        showToast(`LinkedIn share is ready for “${item.title || "Campus moment"}” in this demo.`)
                      }
                    >
                      LinkedIn
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        showToast(`Instagram share is ready for “${item.title || "Campus moment"}” in this demo.`)
                      }
                    >
                      Instagram
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="gallery-empty-state soft-card">
              <p className="eyebrow">NO PHOTOS YET</p>
              <h3>Start this event album.</h3>
              <p>Upload the team photos from {selectedEvent.title} to build its event memory wall.</p>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="page gallery-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">CAMPUS MOMENTS</p>
          <h1>
            Event
            <br />
            <span>gallery.</span>
          </h1>
        </div>
        <div className="gallery-header-actions">
          <p>
            {isOrganiser ? "Albums for the events you created." : "Albums for the events you have registered for."} Open one to upload moments or download photos.
          </p>
        </div>
      </div>

      {!galleryEvents.length && (
        <div className="soft-card empty-card">
          <p className="eyebrow">NO ALBUMS YET</p>
          <h3>
            {isOrganiser ? "Albums appear once you create an event." : "Albums appear once you register for an event."}
          </h3>
          <button
            type="button"
            className="btn btn-dark"
            onClick={() => navigate(isOrganiser ? "/create" : "/events")}
          >
            {isOrganiser ? "Create an event" : "Explore events"} ↗
          </button>
        </div>
      )}

      <div className="gallery-event-grid">
        {galleryEvents.map((event, index) => {
          const count = galleryItems.filter((item) => Number(item.eventId) === Number(event.id)).length;
          return (
            <button
              key={event.id}
              type="button"
              className={`gallery-event-card ${index % 3 === 1 ? "gallery-event-card-tall" : ""}`}
              onClick={() => selectGalleryEvent(event.id)}
            >
              <div className="gallery-event-cover">
                <img src={event.image} alt={event.title} loading="lazy" />
                <div className="gallery-event-shade" />
                <span className="gallery-event-category">{event.category}</span>
                <strong>{event.title}</strong>
              </div>
              <div className="gallery-event-info">
                <div>
                  <small>
                    {event.date} · {event.venue}
                  </small>
                  <p>
                    {count} {count === 1 ? "moment" : "moments"} in this album
                  </p>
                </div>
                <span className="gallery-event-arrow">↗</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
