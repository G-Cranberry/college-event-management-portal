import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePortal } from "../../context/PortalContext";
import { yearLabel } from "../../utils/dates";

export function EditProfileModal() {
  const { user, updateProfile } = useAuth();
  const { closeModal, showToast } = usePortal();

  const [name, setName] = useState(user?.name || "");
  const [college, setCollege] = useState(user?.college || "");
  const [rollNo, setRollNo] = useState(user?.rollNo || "");
  const [degree, setDegree] = useState(user?.degree || "");
  const [year, setYear] = useState(user?.year ? String(user.year) : "");
  const [saving, setSaving] = useState(false);
  const email = user?.email || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !college.trim() || !rollNo.trim() || !degree.trim() || !/^[1-9]$/.test(String(year).trim())) {
      showToast("Please fill in your name, college, roll number, degree, and year.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        email,
        college: college.trim(),
        rollNo: rollNo.trim(),
        degree: degree.trim(),
        year: String(year).trim()
      });
      closeModal();
      showToast("Profile updated successfully.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <p className="eyebrow">PROFILE SETTINGS</p>
      <h2>{user?.college && user?.rollNo ? "Edit your profile" : "Complete your profile"}</h2>
      <form className="profile-edit-form" onSubmit={handleSubmit}>
        <div className="profile-edit-grid">
          <label>
            <span>Full name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              disabled={saving}
              required
            />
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
            <input
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="Your college / university"
              disabled={saving}
              required
            />
          </label>
          <label>
            <span>Roll No</span>
            <input
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="e.g. 21CS101"
              disabled={saving}
              required
            />
          </label>
          <label>
            <span>Degree</span>
            <input
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="e.g. B.Tech CSE"
              list="editDegreeList"
              disabled={saving}
              required
            />
            <datalist id="editDegreeList">
              <option value="B.Tech" />
              <option value="B.E." />
              <option value="B.Sc" />
              <option value="B.Com" />
              <option value="BBA" />
              <option value="BCA" />
              <option value="B.A." />
              <option value="M.Tech" />
              <option value="M.Sc" />
              <option value="MBA" />
              <option value="MCA" />
              <option value="Ph.D" />
            </datalist>
          </label>
          <label>
            <span>Year</span>
            <select value={year} onChange={(e) => setYear(e.target.value)} disabled={saving} required>
              <option value="" disabled>
                Select your year
              </option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={String(n)}>
                  {yearLabel(n)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn btn-dark" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </button>
      </form>
    </>
  );
}
