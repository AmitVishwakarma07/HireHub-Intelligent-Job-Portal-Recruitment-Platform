export function scoreJobMatch(candidateSkills = [], requiredSkills = []) {
  const normalize = (value) => String(value).trim().toLowerCase();
  const candidate = new Set(candidateSkills.map(normalize).filter(Boolean));
  const required = [...new Set(requiredSkills.map(normalize).filter(Boolean))];
  const matched = required.filter((skill) => candidate.has(skill));
  const missing = required.filter((skill) => !candidate.has(skill));
  return {
    percentage: required.length ? Math.round((matched.length / required.length) * 100) : 0,
    matchedSkills: matched,
    missingSkills: missing,
  };
}
