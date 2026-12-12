import { useId, useState } from "react";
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
    openModal,
    showToast
  } = usePortal();
  const navigate = useNavigate();
  const albumUploadId = useId();
  const studioUploadId = useId();

  const [postEventId, setPostEventId] = useState("");
  const [postCaption, setPostCaption] = useState("");
  const [uploading, setUploading] = useState(false);

  const activePostEventId =
    postEventId && galleryEvents.some((ev) => String(ev.id) === String(postEventId))
      ? Number(postEventId)
      : galleryEvents[0]?.id || "";

  const selectedEvent = selectedGalleryEventId
    ? galleryEvents.find((ev) => ev.id === selectedGalleryEventId) || null
    : null;

  const canDeletePhoto = (item, event) => {
    if (item.demo) return false;
    return !item.uid || item.uid === uid || isOwnEvent(event);
  };

  const handleUpload = async (e, eventId, customCaption = "") => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const targetEvent = galleryEvents.find((item) => item.id === Number(eventId));
    if (!targetEvent) {
      showToast("Choose a valid target event first.");
      return;
    }

    const isImageFile = (file) =>
      (file.type && file.type.startsWith("image/")) ||
      /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name || "");

    const pending = files.filter(isImageFile);
    if (!pending.length) {
      showToast("Please choose an image file (JPG, PNG, WebP, or GIF).");
      return;
    }

    const validFiles = pending.filter((file) => {
      if (file.size > 15 * 1024 * 1024) {
        showToast("Please keep individual images under 15 MB.");
        return false;
      }
      return true;
    });
    if (!validFiles.length) return;

    setUploading(true);
    try {
      const results = await Promise.all(
        validFiles.map(async (file, index) => {
          const src = await readFileAsDataURL(file);
          return {
            id: `upload-${Date.now()}-${index}`,
            eventId: targetEvent.id,
            src,
            title: (customCaption || file.name.replace(/\.[^/.]+$/, "")).trim() || targetEvent.title,
            caption: customCaption ? `${targetEvent.title} · ${customCaption.trim()}` : `${targetEvent.title} · Gallery upload`,
            teamMember: displayName || "Campusly member",
            uid,
            demo: false
          };
        })
      );
      addGalleryPhotos(results, `Posted to ${targetEvent.title} gallery.`);
      if (customCaption) setPostCaption("");
    } catch (err) {
      showToast(err?.message || "Could not read one of the selected photos.");
    } finally {
      setUploading(false);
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
            {isOrganiser && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => openModal("posterStudio", { eventId: selectedEvent.id })}
              >
                Create &amp; post poster
              </button>
            )}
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
            <label
              htmlFor={albumUploadId}
              className={`btn btn-dark upload-photo-btn${uploading ? " is-disabled" : ""}`}
              aria-disabled={uploading}
            >
              {uploading ? "Uploading…" : isOrganiser ? "Upload & post photo" : "Upload team photo"}
            </label>
            <input
              id={albumUploadId}
              className="sr-file-input"
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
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
            {isOrganiser
              ? "Select any event below to upload photos or post an official poster directly to its album."
              : "Albums from your registered events and organizer-posted galleries."}
          </p>
        </div>
      </div>

      {isOrganiser && galleryEvents.length > 0 && (
        <div className="soft-card gallery-org-bar">
          <div>
            <p className="eyebrow">ORGANIZER GALLERY STUDIO</p>
            <h3>Post photos or posters to an event gallery</h3>
          </div>
          <div className="gallery-org-controls">
            <select
              aria-label="Choose event album"
              value={activePostEventId}
              onChange={(e) => setPostEventId(e.target.value)}
            >
              {galleryEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} {isOwnEvent(ev) ? "(Created by you)" : `(${ev.date})`}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Photo caption or title (optional)"
              value={postCaption}
              onChange={(e) => setPostCaption(e.target.value)}
            />
            <label
              htmlFor={studioUploadId}
              className={`btn btn-lime${uploading || !activePostEventId ? " is-disabled" : ""}`}
              aria-disabled={uploading || !activePostEventId}
            >
              {uploading ? "Posting…" : "Upload & post photo"}
            </label>
            <button
              type="button"
              className="btn btn-outline"
              disabled={!activePostEventId}
              onClick={() => openModal("posterStudio", { eventId: activePostEventId })}
            >
              Create poster
            </button>
            <input
              id={studioUploadId}
              className="sr-file-input"
              type="file"
              accept="image/*"
              multiple
              disabled={uploading || !activePostEventId}
              onChange={async (e) => {
                await handleUpload(e, activePostEventId, postCaption);
                if (activePostEventId) selectGalleryEvent(activePostEventId);
              }}
            />
          </div>
        </div>
      )}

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
