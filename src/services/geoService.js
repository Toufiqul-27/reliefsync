export const PILOT_BOUNDS = { minLatitude: 24.4, maxLatitude: 25.3, minLongitude: 91.0, maxLongitude: 92.5 };

export function isValidCoordinate(position) {
  return Array.isArray(position) && position.length === 2 &&
    Number.isFinite(position[0]) && Number.isFinite(position[1]) &&
    position[0] >= -90 && position[0] <= 90 && position[1] >= -180 && position[1] <= 180;
}

export function normalizeGeoRecord(record) {
  const position = [Number(record.latitude), Number(record.longitude)];
  if (!isValidCoordinate(position)) throw new Error("Invalid geographic coordinates");
  return { id: String(record.id), name: String(record.name), position, sourceUrl: record.sourceUrl || null,
    verifiedAt: record.verifiedAt || null, license: record.license || null };
}
