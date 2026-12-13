import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BUS_ROUTES } from "../../data/defaults";
import { useAuth } from "../../context/AuthContext";
import { usePortal } from "../../context/PortalContext";

const validPhone = (v) => /^\d{10}$/.test(String(v).replace(/[\s-]/g, ""));

function Stepper({ labels, step }) {
  return (
    <div className="wizard-steps">
      {labels.map((l, i) => (
        <span key={l} className={i + 1 === step ? "active" : i + 1 < step ? "done" : ""}>
          <b>{i + 1 < step ? "✓" : i + 1}</b>
          {l}
        </span>
      ))}
    </div>
  );
}

function NoTransportEvents({ what }) {
  const { events, registrations, closeModal } = usePortal();
  const navigate = useNavigate();
  const hasRegs = events.some((e) => registrations.includes(e.id));

  return hasRegs ? (
    <>
      <p className="eyebrow">{what}</p>
      <h2>Transport is already arranged.</h2>
      <p>
        Each event allows either a bus seat or a carpool (offering or requesting a ride), not both. Every event you're registered for already has one. Cancel it first if you want to switch.
      </p>
      <button type="button" className="btn btn-dark" onClick={closeModal}>
        Got it
      </button>
    </>
  ) : (
    <>
      <p className="eyebrow">{what}</p>
      <h2>Register for an event first.</h2>
      <p>Transport is arranged per event, so you need to be registered for at least one event.</p>
      <button
        type="button"
        className="btn btn-dark"
        onClick={() => {
          closeModal();
          navigate("/events");
        }}
      >
        Explore events ↗
      </button>
    </>
  );
}

export function BusWizardModal() {
  const { user } = useAuth();
  const { events, registrations, myTransport, seatsLeftBus, bookBusSeat, closeModal } = usePortal();

  const options = events.filter((e) => registrations.includes(e.id) && !myTransport(e.id).any);
  const [step, setStep] = useState(1);
  const [eventId, setEventId] = useState(() => options[0]?.id || 0);
  const [routeId, setRouteId] = useState("");
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);

  if (confirmed) {
    return (
      <div className="registration-success">
        <div className="success-mark">✓</div>
        <p className="eyebrow">SEAT RESERVED</p>
        <h2>You're on the bus.</h2>
        <p>
          {confirmed.route.name}, departing {confirmed.route.time}, for {confirmed.eventTitle}.
        </p>
        <p>
          <strong>Booking ID: {confirmed.id}</strong>
        </p>
        <div className="success-actions">
          <button type="button" className="btn btn-dark" onClick={closeModal}>
            Done
          </button>
        </div>
      </div>
    );
  }

  if (!options.length) return <NoTransportEvents what="BUS RESERVATION" />;

  const ev = events.find((e) => e.id === eventId) || options[0];
  const selectedRoute = BUS_ROUTES.find((r) => r.id === routeId);

  const handleNext = () => {
    setError("");
    if (step === 2 && !routeId) {
      setError("Choose a route to continue.");
      return;
    }
    if (step === 3) {
      if (!name.trim()) {
        setError("Enter your name.");
        return;
      }
      if (!validPhone(phone)) {
        setError("Enter a valid 10 digit phone number.");
        return;
      }
    }
    if (step === 4) {
      const res = bookBusSeat({ eventId: ev.id, routeId, name: name.trim(), phone: phone.trim() });
      if (res.error === "already") {
        closeModal();
        return;
      }
      if (res.error === "full") {
        setStep(2);
        setRouteId("");
        setError("That route just filled up. Choose another.");
        return;
      }
      setConfirmed(res);
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <>
      <p className="eyebrow">BUS RESERVATION</p>
      <Stepper labels={["Event", "Route", "Details", "Confirm"]} step={step} />

      {step === 1 && (
        <>
          <h2>Which event are you travelling to?</h2>
          <p className="muted-note">Only events without a bus seat or carpool are listed.</p>
          <div className="choice-list">
            {options.map((e) => (
              <label key={e.id} className="choice">
                <input
                  type="radio"
                  name="ev"
                  checked={e.id === ev.id}
                  onChange={() => setEventId(e.id)}
                />
                <div>
                  <strong>{e.title}</strong>
                  <small>
                    {e.date} · {e.time} · {e.venue}
                  </small>
                </div>
              </label>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2>Choose your route</h2>
          <div className="choice-list">
            {BUS_ROUTES.map((r) => {
              const left = seatsLeftBus(ev.id, r.id);
              return (
                <label key={r.id} className={`choice ${left ? "" : "disabled"}`}>
                  <input
                    type="radio"
                    name="rt"
                    checked={routeId === r.id}
                    disabled={!left}
                    onChange={() => setRouteId(r.id)}
                  />
                  <div>
                    <strong>{r.name}</strong>
                    <small>
                      Departs {r.time} · {left ? `${left} seats left` : "Full"}
                    </small>
                  </div>
                </label>
              );
            })}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h2>Your details</h2>
          <label className="form-field">
            <span>Full name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </label>
          <label className="form-field">
            <span>Phone number</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="numeric"
              placeholder="10 digit mobile number"
            />
          </label>
        </>
      )}

      {step === 4 && selectedRoute && (
        <>
          <h2>Review and confirm</h2>
          <div className="detail-list">
            <div className="detail-row">
              <span>Event</span>
              <strong>{ev.title}</strong>
            </div>
            <div className="detail-row">
              <span>Route</span>
              <strong>{selectedRoute.name}</strong>
            </div>
            <div className="detail-row">
              <span>Departure</span>
              <strong>{selectedRoute.time}</strong>
            </div>
            <div className="detail-row">
              <span>Passenger</span>
              <strong>{name}</strong>
            </div>
            <div className="detail-row">
              <span>Phone</span>
              <strong>{phone}</strong>
            </div>
          </div>
        </>
      )}

      {error && <p className="wizard-error">{error}</p>}
      <div className="modal-actions-row">
        {step > 1 && (
          <button type="button" className="btn btn-outline" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        )}
        <button type="button" className="btn btn-dark" onClick={handleNext}>
          {step === 4 ? "Confirm reservation ↗" : "Next →"}
        </button>
      </div>
    </>
  );
}

export function OfferRideWizardModal() {
  const { user } = useAuth();
  const { events, registrations, myTransport, publishRideOffer, closeModal } = usePortal();

  const options = events.filter((e) => registrations.includes(e.id) && !myTransport(e.id).any);
  const [step, setStep] = useState(1);
  const [eventId, setEventId] = useState(() => options[0]?.id || 0);
  const [from, setFrom] = useState("");
  const [time, setTime] = useState("");
  const [seats, setSeats] = useState(2);
  const [fare, setFare] = useState(0);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);

  if (confirmed) {
    return (
      <div className="registration-success">
        <div className="success-mark">✓</div>
        <p className="eyebrow">RIDE PUBLISHED</p>
        <h2>Your ride is live.</h2>
        <p>
          Classmates registered for {confirmed.eventTitle} can now request a seat. You'll be notified and can accept or decline each request.
        </p>
        <div className="success-actions">
          <button type="button" className="btn btn-dark" onClick={closeModal}>
            Done
          </button>
        </div>
      </div>
    );
  }

  if (!options.length) return <NoTransportEvents what="OFFER A RIDE" />;

  const ev = events.find((e) => e.id === eventId) || options[0];

  const handleNext = () => {
    setError("");
    if (step === 2) {
      if (!from.trim()) {
        setError("Enter a pickup area.");
        return;
      }
      if (!time) {
        setError("Choose a departure time.");
        return;
      }
    }
    if (step === 3) {
      if (!name.trim()) {
        setError("Enter your name.");
        return;
      }
      if (!validPhone(phone)) {
        setError("Enter a valid 10 digit phone number.");
        return;
      }
    }
    if (step === 4) {
      const res = publishRideOffer({
        eventId: ev.id,
        from: from.trim(),
        time,
        seats: Number(seats),
        fare: Math.max(0, Number(fare) || 0),
        name: name.trim(),
        phone: phone.trim(),
        vehicle: vehicle.trim()
      });
      setConfirmed(res);
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <>
      <p className="eyebrow">CARPOOL · OFFER A RIDE</p>
      <Stepper labels={["Event", "Trip", "Contact", "Publish"]} step={step} />

      {step === 1 && (
        <>
          <h2>Which event are you driving to?</h2>
          <p className="muted-note">Only events without a bus seat or carpool are listed.</p>
          <div className="choice-list">
            {options.map((e) => (
              <label key={e.id} className="choice">
                <input
                  type="radio"
                  name="ev"
                  checked={e.id === ev.id}
                  onChange={() => setEventId(e.id)}
                />
                <div>
                  <strong>{e.title}</strong>
                  <small>
                    {e.date} · {e.venue}
                  </small>
                </div>
              </label>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2>Trip details</h2>
          <label className="form-field">
            <span>Pickup area</span>
            <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="e.g. Sarabha Nagar" />
          </label>
          <label className="form-field">
            <span>Departure time</span>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Seats available</span>
            <select value={seats} onChange={(e) => setSeats(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Cost share per seat (₹, 0 for free)</span>
            <input
              type="number"
              min="0"
              max="2000"
              value={fare}
              onChange={(e) => setFare(e.target.value)}
            />
          </label>
        </>
      )}

      {step === 3 && (
        <>
          <h2>Contact details</h2>
          <p className="muted-note">Shared only with riders you accept.</p>
          <label className="form-field">
            <span>Your name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Phone number</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="numeric"
              placeholder="10 digit mobile number"
            />
          </label>
          <label className="form-field">
            <span>Vehicle (optional)</span>
            <input
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              placeholder="e.g. White Swift, PB10 AB 1234"
            />
          </label>
        </>
      )}

      {step === 4 && (
        <>
          <h2>Review and publish</h2>
          <div className="detail-list">
            <div className="detail-row">
              <span>Event</span>
              <strong>{ev.title}</strong>
            </div>
            <div className="detail-row">
              <span>Pickup</span>
              <strong>{from}</strong>
            </div>
            <div className="detail-row">
              <span>Departure</span>
              <strong>{time}</strong>
            </div>
            <div className="detail-row">
              <span>Seats</span>
              <strong>{seats}</strong>
            </div>
            <div className="detail-row">
              <span>Cost share</span>
              <strong>{Number(fare) ? `₹${fare} per seat` : "Free"}</strong>
            </div>
            <div className="detail-row">
              <span>Contact</span>
              <strong>
                {name} · {phone}
              </strong>
            </div>
          </div>
        </>
      )}

      {error && <p className="wizard-error">{error}</p>}
      <div className="modal-actions-row">
        {step > 1 && (
          <button type="button" className="btn btn-outline" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        )}
        <button type="button" className="btn btn-dark" onClick={handleNext}>
          {step === 4 ? "Publish ride ↗" : "Next →"}
        </button>
      </div>
    </>
  );
}

export function JoinRideWizardModal({ rideId }) {
  const { user } = useAuth();
  const { events, rides, requestRideSeat, closeModal } = usePortal();

  const ride = rides.find((r) => r.id === rideId);
  const [step, setStep] = useState(1);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (!ride) return null;
  const evTitle = (events.find((e) => e.id === Number(ride.eventId)) || {}).title || "Event";
  const seatsLeft = Math.max(
    0,
    ride.seats - Math.max(Number(ride.acceptedCount) || 0, ride.requests.filter((q) => q.status === "accepted").length)
  );

  if (sent) {
    return (
      <div className="registration-success">
        <div className="success-mark">✓</div>
        <p className="eyebrow">REQUEST SENT</p>
        <h2>Waiting for {ride.driverName}.</h2>
        <p>Track the status under "My ride requests".</p>
        <div className="success-actions">
          <button type="button" className="btn btn-dark" onClick={closeModal}>
            Done
          </button>
        </div>
      </div>
    );
  }

  const handleNext = () => {
    setError("");
    if (step === 2) {
      if (!name.trim()) {
        setError("Enter your name.");
        return;
      }
      if (!validPhone(phone)) {
        setError("Enter a valid 10 digit phone number.");
        return;
      }
    }
    if (step === 3) {
      const ok = requestRideSeat({ rideId: ride.id, name: name.trim(), phone: phone.trim(), note: note.trim() });
      if (!ok) {
        closeModal();
        return;
      }
      setSent(true);
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <>
      <p className="eyebrow">CARPOOL · REQUEST A SEAT</p>
      <Stepper labels={["Ride", "Your details", "Send"]} step={step} />

      {step === 1 && (
        <>
          <h2>Ride details</h2>
          <div className="detail-list">
            <div className="detail-row">
              <span>Driver</span>
              <strong>{ride.driverName}</strong>
            </div>
            <div className="detail-row">
              <span>Event</span>
              <strong>{evTitle}</strong>
            </div>
            <div className="detail-row">
              <span>Pickup</span>
              <strong>{ride.from}</strong>
            </div>
            <div className="detail-row">
              <span>Departure</span>
              <strong>{ride.time}</strong>
            </div>
            <div className="detail-row">
              <span>Seats left</span>
              <strong>{seatsLeft}</strong>
            </div>
            <div className="detail-row">
              <span>Cost share</span>
              <strong>{ride.fare ? `₹${ride.fare} per seat` : "Free"}</strong>
            </div>
            {ride.vehicle && (
              <div className="detail-row">
                <span>Vehicle</span>
                <strong>{ride.vehicle}</strong>
              </div>
            )}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2>Your details</h2>
          <label className="form-field">
            <span>Your name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Phone number</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="numeric"
              placeholder="10 digit mobile number"
            />
          </label>
          <label className="form-field">
            <span>Note to driver (optional)</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. I'll wait at the main gate"
            />
          </label>
        </>
      )}

      {step === 3 && (
        <>
          <h2>Send your request</h2>
          <p>
            {ride.driverName} will review it. You'll get a notification when they accept or decline, and you'll see their phone number once accepted.
          </p>
          <div className="detail-list">
            <div className="detail-row">
              <span>You</span>
              <strong>
                {name} · {phone}
              </strong>
            </div>
            {note && (
              <div className="detail-row">
                <span>Note</span>
                <strong>{note}</strong>
              </div>
            )}
          </div>
        </>
      )}

      {error && <p className="wizard-error">{error}</p>}
      <div className="modal-actions-row">
        {step > 1 && (
          <button type="button" className="btn btn-outline" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        )}
        <button type="button" className="btn btn-dark" onClick={handleNext}>
          {step === 3 ? "Send request ↗" : "Next →"}
        </button>
      </div>
    </>
  );
}
