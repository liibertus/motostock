export const getTodayWib = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

export const toWibDateInput = (dateOrIso) => {
  if (!dateOrIso) return getTodayWib();
  const d = new Date(dateOrIso);
  if (Number.isNaN(d.getTime())) return String(dateOrIso);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
};

export const formatTanggalWib = (dateOrIso, withTime = false) => {
  if (!dateOrIso) return "-";
  const d = new Date(dateOrIso);
  if (Number.isNaN(d.getTime())) return String(dateOrIso);
  const datePart = d.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  if (!withTime) return datePart;
  const timePart = d.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${datePart}, ${timePart} WIB`;
};