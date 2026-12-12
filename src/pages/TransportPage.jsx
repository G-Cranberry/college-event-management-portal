import { useNavigate } from "react-router-dom";
import { BUS_ROUTES } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function TransportPage() {
  const { user, uid, isOrganiser, profileComplete } = useAuth();
  const {
    events,
    registrations,
    isOwnEvent,
    busBookings,
    rides,
    myTransport,
    cancelBusBooking,
    answerRideRequest,
    cancelRideRequest,
    cancelRideOffer,
    openModal,
    showToast
  } = usePortal();
  const navigate = useNavigate();

  const requireUserAction = (action) => {
    if (!user) {
      showToast("Please sign in to arrange transport.");
      navigate("/signin");
      return;
    }
    if (!profileComplete) {
      showToast("Complete your profile before arranging transport.");
      navigate("/profile?complete=1");
      return;
    }
    action();
  };

  const eventTitle = (id) => (events.find((e) => e.id === Number(id)) || {}).title || "Event";
  const rideSeatsLeft = (ride) => ride.seats - ride.requests.filter((q) => q.status === "accepted").length;

  if (isOrganiser) {
    const mine = events.filter(isOwnEvent);
    return (
      <section className="page">
        <div className="page-header">
          <div>
            <p className="eyebrow">GET THERE</p>
            <h1>
              Transport
              <br />
              <span>demand.</span>
            </h1>
          </div>
          <p>See how many participants reserved college bus seats or are sharing rides to your events.</p>
        </div>

        {mine.length ? (
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  {BUS_ROUTES.map((r) => (
                    <th key={r.id}>Bus {r.id}</th>
                  ))}
                  <th>Carpools</th>
                </tr>
              </thead>
              <tbody>
                {mine.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <strong>{e.title}</strong>
                    </td>
                    {BUS_ROUTES.map((r) => (
                      <td key={r.id}>
                        {busBookings.filter((b) => b.eventId === e.id && b.routeId === r.id).length} / {r.capacity}
                      </td>
                    ))}
                    <td>{rides.filter((r) => r.eventId === e.id).length} offered</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="soft-card empty-card">
            <p className="eyebrow">NO EVENTS YET</p>
            <h3>Create an event to see transport demand.</h3>
            <button type="button" className="btn btn-dark" onClick={() => navigate("/create")}>
              Create an event ↗
            </button>
          </div>
        )}
      </section>
    );
  }

  const myRegEvents = events.filter((e) => registrations.includes(e.id));
  const transportOptions = myRegEvents.filter((e) => !myTransport(e.id).any);
  const myBookings = busBookings.filter((b) => b.uid === uid);
  const myOffers = rides.filter((r) => r.uid === uid);
  const myRequests = rides.flatMap((r) =>
    r.requests.filter((q) => q.uid === uid).map((q) => ({ ride: r, req: q }))
  );
  const availableRides = rides.filter(
    (r) =>
      r.uid !== uid &&
      registrations.includes(r.eventId) &&
      rideSeatsLeft(r) > 0 &&
      !myTransport(r.eventId).any
  );
  const next = myBookings[0];
  const nextRoute = next && BUS_ROUTES.find((r) => r.id === next.routeId);

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">GET THERE</p>
          <h1>
            Move
            <br />
            <span>together.</span>
          </h1>
        </div>
        <p>
          For each event you're registered for, pick one way to get there: a college bus seat or a carpool (offer a ride or request one).
        </p>
      </div>

      <div className="transport-hero">
        <article className="transport-intro">
          <p className="eyebrow" style={{ color: "rgba(255,255,255,.6)" }}>
            COLLEGE BUS
          </p>
          <h2>
            Routes that
            <br />
            keep you moving.
          </h2>
          <p>Pick an event, choose a route and confirm your seat.</p>
        </article>
        <article className="route-card">
          <span className="eyebrow">YOUR NEXT BUS</span>
          <div className="route-number" style={!next ? { fontSize: "42px" } : undefined}>
            {nextRoute ? nextRoute.time.slice(0, 5) : "None"}
          </div>
          <div>
            <div className="route-line">
              {nextRoute ? nextRoute.name.toUpperCase() : "NO SEAT RESERVED YET"}
            </div>
            <p className="route-sub-note">
              {next ? eventTitle(next.eventId) : "Reserve a seat below."}
            </p>
          </div>
        </article>
      </div>

      <div className="transport-grid">
        <article className="soft-card transport-card">
          <p className="eyebrow">01 · BUS FACILITY</p>
          <h3>Reserve a seat.</h3>
          <p>Four steps: event → route → your details → confirm.</p>
          <button type="button" className="btn btn-dark" onClick={() => requireUserAction(() => openModal("busWizard"))}>
            Reserve a bus seat ↗
          </button>
          <div className="transport-options">
            {myBookings.length ? (
              myBookings.map((b) => {
                const rt = BUS_ROUTES.find((r) => r.id === b.routeId);
                return (
                  <div key={b.id} className="transport-option">
                    <div>
                      <strong>{eventTitle(b.eventId)}</strong>
                      <small>
                        {rt?.name} · {rt?.time} · {b.id}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-light"
                      onClick={() => cancelBusBooking(b.id)}
                    >
                      Cancel
                    </button>
                  </div>
                );
              })
            ) : (
              <p className="muted-note">No bus seats reserved.</p>
            )}
          </div>
        </article>

        <article className="soft-card transport-card">
          <p className="eyebrow">02 · CARPOOL</p>
          <h3>Share the ride.</h3>
          <p>Request a seat in a classmate's car, or offer your own. Drivers approve each request.</p>
          <button type="button" className="btn btn-lime" onClick={() => requireUserAction(() => openModal("offerWizard"))}>
            Offer a ride +
          </button>
          <div className="transport-options">
            <p className="eyebrow" style={{ marginTop: "6px" }}>
              RIDES FOR YOUR EVENTS
            </p>
            {availableRides.length ? (
              availableRides.map((r) => {
                const left = rideSeatsLeft(r);
                return (
                  <div key={r.id} className="transport-option">
                    <div>
                      <strong>
                        {r.driverName} · {r.from}
                      </strong>
                      <small>
                        {eventTitle(r.eventId)} · {r.time} · {left} seat{left === 1 ? "" : "s"} ·{" "}
                        {r.fare ? `₹${r.fare}/seat` : "Free"}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-light"
                      onClick={() => requireUserAction(() => openModal("joinWizard", { rideId: r.id }))}
                    >
                      Request
                    </button>
                  </div>
                );
              })
            ) : (
              <p className="muted-note">
                {myRegEvents.length
                  ? transportOptions.length
                    ? "No open rides for your events yet."
                    : "Transport is already arranged for your events."
                  : "Register for an event to see rides."}
              </p>
            )}
          </div>
        </article>
      </div>

      <div className="transport-grid">
        <article className="soft-card transport-card">
          <p className="eyebrow">MY RIDE REQUESTS</p>
          <div className="transport-options">
            {myRequests.length ? (
              myRequests.map(({ ride, req }) => (
                <div key={`${ride.id}-${req.uid}`} className="transport-option">
                  <div>
                    <strong>
                      {ride.driverName} → {eventTitle(ride.eventId)}
                    </strong>
                    <small>
                      {ride.from} · {ride.time} · <span className={`status ${req.status}`}>{req.status}</span>
                      {req.status === "accepted" ? ` · Driver: ${ride.phone}` : ""}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => cancelRideRequest(ride.id)}
                  >
                    Cancel
                  </button>
                </div>
              ))
            ) : (
              <p className="muted-note">You haven't requested any rides.</p>
            )}
          </div>
        </article>

        <article className="soft-card transport-card">
          <p className="eyebrow">MY RIDE OFFERS</p>
          <div className="transport-options">
            {myOffers.length ? (
              myOffers.map((r) => (
                <div key={r.id} className="offer-block">
                  <div className="transport-option">
                    <div>
                      <strong>{eventTitle(r.eventId)}</strong>
                      <small>
                        {r.from} · {r.time} · {rideSeatsLeft(r)}/{r.seats} seats left
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-light"
                      onClick={() => cancelRideOffer(r.id)}
                    >
                      Cancel ride
                    </button>
                  </div>
                  {r.requests.map((q) => (
                    <div key={q.uid} className="people-row">
                      <div>
                        <strong>{q.name}</strong>
                        <small>
                          {q.phone}
                          {q.note ? ` · ${q.note}` : ""}
                        </small>
                      </div>
                      {q.status === "pending" ? (
                        <span>
                          <button
                            type="button"
                            className="btn btn-dark"
                            onClick={() => answerRideRequest(r.id, q.uid, true)}
                          >
                            Accept
                          </button>{" "}
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => answerRideRequest(r.id, q.uid, false)}
                          >
                            Decline
                          </button>
                        </span>
                      ) : (
                        <span className={`status ${q.status}`}>{q.status}</span>
                      )}
                    </div>
                  ))}
                </div>
              ))
            ) : (
              <p className="muted-note">You haven't offered any rides.</p>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
