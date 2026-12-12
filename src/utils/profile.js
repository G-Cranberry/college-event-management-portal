const clean = (value) => String(value || "").trim();

export function getMissingProfileFields(profile) {
  if (!profile) return ["Full name", "College", "Roll No", "Degree", "Year"];
  const missing = [];
  if (!clean(profile.name)) missing.push("Full name");
  if (!clean(profile.college)) missing.push("College");
  if (!clean(profile.rollNo)) missing.push("Roll No");
  if (!clean(profile.degree)) missing.push("Degree");
  if (!/^[1-9]$/.test(clean(profile.year))) missing.push("Year");
  return missing;
}

export function isProfileComplete(profile) {
  return !!profile && getMissingProfileFields(profile).length === 0;
}
