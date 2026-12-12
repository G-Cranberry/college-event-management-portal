import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { LEVELS, buildAchievements, levelInfo } from "../utils/achievements";
import { yearLabel } from "../utils/dates";

export function ProfilePage() {
  const { user, displayName, isOrganiser, profileComplete, missingProfileFields, switchMode } = useAuth();
  const {
    events,
    registrations,
    registrationDetails,
    attendanceStats,
    certificates,
    medal,
    galleryItems,
    galleryEvents,
    isOwnEvent,
    eventRegistry,
    openModal
  } = usePortal();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const autoOpenedRef = useRef(false);

  useEffect(() => {
    if (!profileComplete && searchParams.get("complete") === "1" && !autoOpenedRef.current) {
      autoOpenedRef.current = true;
      openModal("editProfile");
    } else if (profileComplete && searchParams.get("complete") === "1") {
      setSearchParams({}, { replace: true });
    }
  }, [profileComplete, searchParams, setSearchParams, openModal]);

  const profile = {
    name: user?.name || displayName || (isOrganiser ? "Campusly Organizer" : "Campusly Attendee"),
    email: user?.email || "—",
    college: user?.college || "—",
    rollNo: user?.rollNo || "—",
    degree: user?.degree || "—",
    year: yearLabel(user?.year),
    id: user?.id || "CLY-2026-042",
    joined: user?.joined || "Aug 2026"
  };

  const mine = events.filter(isOwnEvent);
  const regsIn = mine.flatMap((e) => eventRegistry(e.id));
  const activePasses = events.filter((event) => registrations.includes(event.id));
  const attendance = Math.max(0, Number(attendanceStats.attended || 0));
  const streak = Math.max(0, Number(attendanceStats.streak || 0));
  const lvlInfo = levelInfo(attendance);
  const myPhotos = galleryItems.filter((i) => galleryEvents.some((e) => e.id === Number(i.eventId))).length;

  const achievementData = {
    attended: attendance,
    registered: registrations.length,
    teamRegs: registrations.filter((id) => (registrationDetails[id] || {}).mode === "team").length,
    categories: new Set(events.filter((e) => registrations.includes(e.id)).map((e) => e.category)).size,
    certs: certificates.length,
    photos: myPhotos,
    created: mine.length,
    regs: regsIn.length,
    checkedIn: regsIn.filter((r) => r.attended).length,
    certsIssued: regsIn.filter((r) => r.certificate).length
  };

  const badges = buildAchievements(isOrganiser, achievementData);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const recent = isOrganiser
    ? mine.slice(0, 4).map((event) => ({
        label: "Event created",
        title: event.title,
        meta: `${event.date} · ${eventRegistry(event.id).length} registered`
      }))
    : [
        ...activePasses.slice(0, 2).map((event) => ({
          label: "Event pass active",
          title: event.title,
          meta: `${event.date} · ${event.venue}`
        })),
        ...certificates.slice(0, 2).map((certificate) => ({
          label: "Certificate added",
          title: certificate.event,
          meta: `${certificate.type} · ${certificate.date}`
        }))
      ].slice(0, 4);

  const avatarSrc = user?.avatar?.src;
  const initial = profile.name.charAt(0).toUpperCase();

  const handleModeSwitch = (target) => {
    if (switchMode(target)) {
      navigate("/");
    }
  };

  return (
    <section className="page profile-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">MY PROFILE</p>
          <h1>
            Your
            <br />
            <span>profile.</span>
          </h1>
        </div>
        <p>Your Campusly identity, activity, achievements and event journey — all in one place.</p>
      </div>

      {!profileComplete && (
        <div className="soft-card profile-incomplete-banner" role="status">
          <div>
            <p className="eyebrow">COMPLETE YOUR PROFILE</p>
            <h3>Finish setting up your student details first.</h3>
            <p>
              Missing: <strong>{missingProfileFields.join(", ")}</strong>. Add these details before registering for events, booking transport, or accessing passes.
            </p>
          </div>
          <button type="button" className="btn btn-lime" onClick={() => openModal("editProfile")}>
            Complete profile →
          </button>
        </div>
      )}

      <div className="profile-hero-grid">
        <article className="profile-card-main profile-identity-card">
          <div className="profile-identity-top">
            <button
              type="button"
              className={`profile-big-avatar ${avatarSrc ? "has-img" : ""}`}
              style={avatarSrc ? { backgroundImage: `url('${avatarSrc}')` } : undefined}
              onClick={() => openModal("avatarPicker")}
              aria-label="Change profile picture"
              title="Change profile picture"
            >
              {avatarSrc ? "" : initial}
              <span className={`medal-pin ${medal.slug} medal-pin-lg`} title={medal.detail}>
                {medal.icon}
              </span>
              <span className="pba-cam">
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 8h3l1.8-2.5h6.4L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
              </span>
            </button>

            <a className="profile-level-badge" href="#achievements" title={medal.detail}>
              <span className={`lvl-medal ${medal.slug}`}>{medal.icon}</span>
              {isOrganiser ? "Organizer" : lvlInfo.current.name}
            </a>
          </div>

          <p className="eyebrow">{isOrganiser ? "ORGANIZER" : "PARTICIPANT"}</p>
          <h2>{profile.name}</h2>

          <div className="profile-info-grid">
            <div>
              <span>EMAIL</span>
              <strong>{profile.email}</strong>
            </div>
            <div>
              <span>CAMPUSLY ID</span>
              <strong>{profile.id}</strong>
            </div>
            <div>
              <span>COLLEGE</span>
              <strong>{profile.college}</strong>
            </div>
            <div>
              <span>ROLL NO</span>
              <strong>{profile.rollNo}</strong>
            </div>
            <div>
              <span>DEGREE</span>
              <strong>{profile.degree}</strong>
            </div>
            <div>
              <span>YEAR</span>
              <strong>{profile.year}</strong>
            </div>
            <div>
              <span>MEMBER SINCE</span>
              <strong>{profile.joined}</strong>
            </div>
          </div>

          <div className="profile-actions">
            <button type="button" className="btn btn-dark" onClick={() => openModal("editProfile")}>
              Edit profile
            </button>
            <button type="button" className="btn btn-outline" onClick={() => openModal("avatarPicker")}>
              Change photo
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate(isOrganiser ? "/manage" : "/wallet")}
            >
              {isOrganiser ? "Manage events ↗" : "Open passbook ↗"}
            </button>
          </div>

          <div className="mode-switch" role="group" aria-label="Switch mode">
            <span>USING CAMPUSLY AS</span>
            <button
              type="button"
              className={!isOrganiser ? "active" : ""}
              onClick={() => handleModeSwitch("attendee")}
            >
              Participant
            </button>
            <button
              type="button"
              className={isOrganiser ? "active" : ""}
              onClick={() => handleModeSwitch("organiser")}
            >
              Organizer
            </button>
          </div>
        </article>

        <div className="profile-right-column">
          <div className="profile-stats profile-stat-grid">
            {isOrganiser ? (
              <>
                <article>
                  <strong>{mine.length}</strong>
                  <span>EVENTS CREATED</span>
                </article>
                <article>
                  <strong>{regsIn.length}</strong>
                  <span>REGISTRATIONS</span>
                </article>
                <article>
                  <strong>{regsIn.filter((r) => r.attended).length}</strong>
                  <span>CHECKED IN</span>
                </article>
                <article>
                  <strong>{regsIn.filter((r) => r.certificate).length}</strong>
                  <span>CERTIFICATES ISSUED</span>
                </article>
              </>
            ) : (
              <>
                <article>
                  <strong>{activePasses.length}</strong>
                  <span>ACTIVE PASSES</span>
                </article>
                <article>
                  <strong>{registrations.length}</strong>
                  <span>REGISTRATIONS</span>
                </article>
                <article>
                  <strong>{attendance}</strong>
                  <span>EVENTS ATTENDED</span>
                </article>
                <article>
                  <strong>{streak}</strong>
                  <span>CURRENT STREAK</span>
                </article>
                <article>
                  <strong>{certificates.length}</strong>
                  <span>CERTIFICATES</span>
                </article>
              </>
            )}
            <article>
              <strong>{myPhotos}</strong>
              <span>GALLERY PHOTOS</span>
            </article>
          </div>
        </div>
      </div>

      <div className="profile-section-grid">
        <article className="soft-card ach-card" id="achievements">
          <div className="ach-top">
            {isOrganiser ? (
              <>
                <div className="ach-level">
                  <div className="ach-medal legend">♛</div>
                  <div>
                    <p className="eyebrow">ORGANIZER ACHIEVEMENTS</p>
                    <h3>
                      {unlockedCount} of {badges.length} unlocked
                    </h3>
                    <p>
                      Milestones for the events you host, the people you check in and the certificates you issue.
                    </p>
                  </div>
                </div>
                <div>
                  <div className="ach-progress-label">
                    <span>Overall progress</span>
                    <strong>{Math.round((unlockedCount / badges.length) * 100)}%</strong>
                  </div>
                  <div className="ach-bar">
                    <i style={{ width: `${Math.round((unlockedCount / badges.length) * 100)}%` }} />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="ach-level">
                  <div className={`ach-medal ${lvlInfo.current.slug}`}>{lvlInfo.current.icon}</div>
                  <div>
                    <p className="eyebrow">CURRENT LEVEL</p>
                    <h3>{lvlInfo.current.name}</h3>
                    <p>
                      {attendance} event{attendance === 1 ? "" : "s"} attended. Levels are earned by getting checked in at events, not just registering.
                    </p>
                  </div>
                </div>
                <div>
                  <div className="ach-progress-label">
                    <span>
                      {lvlInfo.next ? (
                        <>
                          Next: <strong>{lvlInfo.next.name}</strong>
                        </>
                      ) : (
                        <strong>Top level reached 🎉</strong>
                      )}
                    </span>
                    <span>
                      {lvlInfo.next
                        ? `${lvlInfo.remaining} more event${lvlInfo.remaining === 1 ? "" : "s"}`
                        : ""}
                    </span>
                  </div>
                  <div
                    className="ach-bar"
                    role="progressbar"
                    aria-valuenow={lvlInfo.percent}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  >
                    <i style={{ width: `${lvlInfo.percent}%` }} />
                  </div>
                  <div className="ach-steps">
                    {LEVELS.map((l, i) => (
                      <div
                        key={l.slug}
                        className={`ach-step ${i <= lvlInfo.idx ? "done" : ""} ${i === lvlInfo.idx ? "current" : ""}`}
                      >
                        <b>{l.short}</b>
                        {l.min}+ events
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="ach-badges-head">
            <h4>Badges</h4>
            <span>
              {unlockedCount} / {badges.length} unlocked
            </span>
          </div>
          <div className="ach-badges">
            {badges.map((b) => (
              <div key={b.title} className={`ach-badge ${b.unlocked ? "unlocked" : "locked"}`}>
                <div className="ach-badge-icon">{b.unlocked ? b.icon : "🔒"}</div>
                <div>
                  <strong>{b.title}</strong>
                  <small>{b.desc}</small>
                  {!b.unlocked && (
                    <>
                      <div className="ach-mini">
                        <i style={{ width: `${Math.round((b.value / b.goal) * 100)}%` }} />
                      </div>
                      <small>
                        {b.value} / {b.goal}
                      </small>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="soft-card profile-activity-card">
          <div className="profile-section-heading">
            <div>
              <p className="eyebrow">{isOrganiser ? "YOUR EVENTS" : "RECENT ACTIVITY"}</p>
              <h3>{isOrganiser ? "Recently created" : "Your campus trail"}</h3>
            </div>
          </div>
          <div className="profile-activity-list">
            {recent.length ? (
              recent.map((item, idx) => (
                <div key={`${item.title}-${idx}`} className="profile-activity-item">
                  <span className="profile-activity-dot" />
                  <div>
                    <small>{item.label}</small>
                    <strong>{item.title}</strong>
                    <p>{item.meta}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="profile-empty-activity">
                {isOrganiser
                  ? "Create an event to see it here."
                  : "Start exploring events to build your activity trail."}
              </div>
            )}
          </div>
        </article>
      </div>

      <div className="profile-section-heading profile-quick-heading">
        <div>
          <p className="eyebrow">QUICK ACCESS</p>
          <h3>Jump back into Campusly</h3>
        </div>
      </div>

      <div className="profile-quick-actions">
        {(isOrganiser
          ? [
              ["01", "My events", "Events you created", "/events"],
              ["02", "Create event", "Publish a new listing", "/create"],
              ["03", "Scanner", "Check passes at the door", "/scanner"],
              ["04", "Manage", "Attendance & certificates", "/manage"]
            ]
          : [
              ["01", "Explore events", "Find something new", "/events"],
              ["02", "My registrations", "See upcoming events", "/registrations"],
              ["03", "My gallery", "Your event moments", "/gallery"],
              ["04", "My passes", "Open your QR passes", "/wallet"]
            ]
        ).map(([num, label, sub, path]) => (
          <button
            key={path}
            type="button"
            className="soft-card profile-quick-action"
            onClick={() => navigate(path)}
          >
            <span>{num}</span>
            <strong>{label}</strong>
            <small>{sub}</small>↗
          </button>
        ))}
      </div>
    </section>
  );
}
