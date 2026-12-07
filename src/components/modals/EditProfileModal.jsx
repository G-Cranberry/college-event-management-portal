import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePortal } from "../../context/PortalContext";
import { yearLabel } from "../../utils/dates";

export function EditProfileModal() {
  const { user, isOrganiser, updateProfile } = useAuth();
  const { closeModal, showToast } = usePortal();

  const [name, setName] = useState(
    user?.name || (isOrganiser ? "Campusly Organizer" : "Campusly Attendee")
  );
  const [college, setCollege] = useState(user?.college || "Campusly Demo College");
  const [rollNo, setRollNo] = useState(user?.rollNo || "");
  const [degree, setDegree] = useState(user?.degree || "");
  const [year, setYear] = useState(String(user?.year || "1"));
  const email = user?.email || "demo@campusly.app";

  const handleSubmit = (e) => {
    e.preventDefault();
    updateProfile({
      name: name.trim(),
      email,
      college: college.trim(),
      rollNo: rollNo.trim(),
      degree: degree.trim(),
      year
    });
    closeModal();
    showToast("Profile updated successfully.");
  };

  return (
    <>
      <p className="eyebrow">PROFILE SETTINGS</p>
      <h2>Edit your profile</h2>
      <form className="profile-edit-form" onSubmit={handleSubmit}>
        <div className="profile-edit-grid">
          <label>
            <span>Full name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            <span>Email</span>
            <input
              type="email"
              value={email}
              readOnly
              title="Your sign-in email can't be changed here"
            />
          </label>
          <label>
            <span>College</span>
            <input value={college} onChange={(e) => setCollege(e.target.value)} required />
          </label>
          <label>
            <span>Roll No</span>
            <input value={rollNo} onChange={(e) => setRollNo(e.target.value)} required />
          </label>
          <label>
            <span>Degree</span>
            <input value={degree} onChange={(e) => setDegree(e.target.value)} required />
          </label>
          <label>
            <span>Year</span>
            <select value={year} onChange={(e) => setYear(e.target.value)} required>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={String(n)}>
                  {yearLabel(n)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn btn-dark" type="submit">
          Save profile
        </button>
      </form>
    </>
  );
}
