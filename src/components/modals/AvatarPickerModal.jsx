import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePortal } from "../../context/PortalContext";
import { readFileAsDataURL } from "../../services/promisesService";
import { PRESET_AVATARS } from "../../utils/avatars";

const AV_VIEW = 300;
const AV_OUT = 256;

export function AvatarPickerModal({ initialTab = "avatars" }) {
  const { user, updateProfile } = useAuth();
  const { closeModal, showToast } = usePortal();

  const [tab, setTab] = useState(initialTab);
  const [hasCropImage, setHasCropImage] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const cropStateRef = useRef({ img: null, scale: 1, base: 1, x: 0, y: 0, drag: null });

  const currentAvatarId = user?.avatar?.id;

  const drawCrop = () => {
    const canvas = canvasRef.current;
    const s = cropStateRef.current;
    if (!canvas || !s.img) return;
    const ctx = canvas.getContext("2d");
    const w = s.img.width * s.base * s.scale;
    const h = s.img.height * s.base * s.scale;
    ctx.clearRect(0, 0, AV_VIEW, AV_VIEW);
    ctx.drawImage(s.img, s.x, s.y, w, h);
  };

  const clampCrop = () => {
    const s = cropStateRef.current;
    if (!s.img) return;
    const w = s.img.width * s.base * s.scale;
    const h = s.img.height * s.base * s.scale;
    s.x = Math.min(0, Math.max(AV_VIEW - w, s.x));
    s.y = Math.min(0, Math.max(AV_VIEW - h, s.y));
  };

  const applyZoom = (nextZoom) => {
    const s = cropStateRef.current;
    const cx = AV_VIEW / 2;
    s.x = cx - (cx - s.x) * (nextZoom / s.scale);
    s.y = cx - (cx - s.y) * (nextZoom / s.scale);
    s.scale = nextZoom;
    clampCrop();
    drawCrop();
    setZoom(nextZoom);
  };

  useEffect(() => {
    if (hasCropImage) drawCrop();
  }, [hasCropImage]);

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showToast("That image is too large (max 8 MB).");
      return;
    }
    try {
      const dataUrl = await readFileAsDataURL(file);
      const img = new Image();
      img.onload = () => {
        const base = Math.max(AV_VIEW / img.width, AV_VIEW / img.height);
        cropStateRef.current = {
          img,
          scale: 1,
          base,
          x: (AV_VIEW - img.width * base) / 2,
          y: (AV_VIEW - img.height * base) / 2,
          drag: null
        };
        setZoom(1);
        setHasCropImage(true);
      };
      img.onerror = () => showToast("Couldn't read that image.");
      img.src = dataUrl;
    } catch {
      showToast("Couldn't read that image.");
    }
  };

  const commitCrop = () => {
    const s = cropStateRef.current;
    if (!s.img) return;
    const out = document.createElement("canvas");
    out.width = AV_OUT;
    out.height = AV_OUT;
    const ctx = out.getContext("2d");
    const k = AV_OUT / AV_VIEW;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, AV_OUT, AV_OUT);
    const w = s.img.width * s.base * s.scale;
    const h = s.img.height * s.base * s.scale;
    ctx.drawImage(s.img, s.x * k, s.y * k, w * k, h * k);
    updateProfile({ avatar: { type: "image", src: out.toDataURL("image/jpeg", 0.88) } });
    closeModal();
    showToast("Profile picture updated.");
  };

  const pickPreset = (preset) => {
    updateProfile({ avatar: { type: "preset", id: preset.id, src: preset.src } });
    closeModal();
    showToast("Profile picture updated.");
  };

  const removeAvatar = () => {
    updateProfile({ avatar: null });
    closeModal();
    showToast("Profile picture removed.");
  };

  return (
    <>
      <p className="eyebrow">PROFILE PICTURE</p>
      <h2>Choose your wizard</h2>
      <p className="av-sub">Pick a house student or a magical friend — or upload your own photo.</p>

      <div className="av-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          className={tab === "avatars" ? "active" : ""}
          onClick={() => setTab("avatars")}
        >
          Avatars
        </button>
        <button
          type="button"
          role="tab"
          className={tab === "upload" ? "active" : ""}
          onClick={() => setTab("upload")}
        >
          Upload photo
        </button>
      </div>

      {tab === "avatars" ? (
        <div className="av-pane">
          <div className="av-grid">
            {PRESET_AVATARS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`av-option ${currentAvatarId === preset.id ? "selected" : ""}`}
                onClick={() => pickPreset(preset)}
                aria-label={preset.name}
                title={preset.name}
              >
                <img src={preset.src} alt={preset.name} />
                <i>
                  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </i>
              </button>
            ))}
          </div>
          {user?.avatar && (
            <button type="button" className="av-remove" onClick={removeAvatar}>
              Remove picture &amp; use my initial
            </button>
          )}
        </div>
      ) : (
        <div className="av-pane">
          {!hasCropImage ? (
            <div
              className={`av-drop ${dragOver ? "over" : ""}`}
              tabIndex={0}
              role="button"
              aria-label="Choose an image from your device"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
              }}
            >
              <span className="av-drop-ico">
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 8h3l1.8-2.5h6.4L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
              </span>
              <strong>Drop an image here or click to browse</strong>
              <small>JPG, PNG or WebP · up to 8 MB</small>
            </div>
          ) : (
            <div className="av-crop">
              <div className="av-stage">
                <canvas
                  ref={canvasRef}
                  width={AV_VIEW}
                  height={AV_VIEW}
                  onPointerDown={(e) => {
                    const s = cropStateRef.current;
                    s.drag = { x: e.clientX, y: e.clientY, ox: s.x, oy: s.y };
                    e.currentTarget.setPointerCapture(e.pointerId);
                    e.currentTarget.classList.add("grabbing");
                  }}
                  onPointerMove={(e) => {
                    const s = cropStateRef.current;
                    if (!s.drag) return;
                    const k = AV_VIEW / e.currentTarget.getBoundingClientRect().width;
                    s.x = s.drag.ox + (e.clientX - s.drag.x) * k;
                    s.y = s.drag.oy + (e.clientY - s.drag.y) * k;
                    clampCrop();
                    drawCrop();
                  }}
                  onPointerUp={(e) => {
                    cropStateRef.current.drag = null;
                    e.currentTarget.classList.remove("grabbing");
                  }}
                  onPointerCancel={(e) => {
                    cropStateRef.current.drag = null;
                    e.currentTarget.classList.remove("grabbing");
                  }}
                  onWheel={(e) => {
                    e.preventDefault();
                    const nextZ = Math.min(3, Math.max(1, zoom - e.deltaY * 0.002));
                    applyZoom(nextZ);
                  }}
                />
                <div className="av-mask" />
              </div>
              <label className="av-zoom">
                <span>Zoom</span>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.01"
                  value={zoom}
                  onChange={(e) => applyZoom(Number(e.target.value))}
                />
              </label>
              <p className="av-hint">Drag to reposition · use the slider to zoom</p>
              <div className="av-crop-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setHasCropImage(false);
                    cropStateRef.current.img = null;
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  Choose another
                </button>
                <button type="button" className="btn btn-dark" onClick={commitCrop}>
                  Save photo
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) handleFile(e.target.files[0]);
            }}
          />
        </div>
      )}
    </>
  );
}
