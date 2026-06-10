export function normalizeRole(role) {
  return String(role || "")
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

export function isSuperAdmin(admin) {
  return normalizeRole(admin?.role) === "superadmin";
}

export function getAdminAssignedLocations(admin) {
  const candidates = [
    admin?.pickupPoint,
    admin?.pickup_point,
    admin?.pickupLocation,
    admin?.pickup_location,
    admin?.assignedLocation,
    admin?.assigned_location,
    admin?.location,
    admin?.locations,
    admin?.pickupPoints,
    admin?.assignedLocations,
  ];

  return candidates
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter(Boolean)
    .map((value) =>
      typeof value === "object" ? value.name || value.location || value.id : value,
    )
    .filter(Boolean)
    .map((value) => String(value).trim().toLowerCase());
}

export function getSalePickupLocation(sale) {
  return (
    sale?.pickupPoint ||
    sale?.pickup_point ||
    sale?.pickupLocation ||
    sale?.pickup_location ||
    sale?.assignedLocation ||
    sale?.assigned_location ||
    sale?.location ||
    ""
  );
}

export function isSaleAssignedToAdmin(sale, admin) {
  const assignedLocations = getAdminAssignedLocations(admin);
  if (!assignedLocations.length) return false;

  const saleLocation = String(getSalePickupLocation(sale)).trim().toLowerCase();
  return Boolean(saleLocation && assignedLocations.includes(saleLocation));
}
