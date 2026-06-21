export function formatCurrency(n: number) {
  return new Intl.NumberFormat("ar-IQ", {
    style: "currency",
    currency: "IQD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatDate(dateStr: string) {
  return new Date(dateStr + (dateStr.includes("Z") ? "" : "Z")).toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(dateStr: string) {
  return new Date(dateStr + (dateStr.includes("Z") ? "" : "Z")).toLocaleString("ar-SA");
}

export function isOverdue(dueDate: string | null) {
  if (!dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(dueDate) < today;
}

export function isDueToday(dueDate: string | null) {
  if (!dueDate) return false;
  const today = new Date().toISOString().split("T")[0];
  return dueDate.startsWith(today);
}
