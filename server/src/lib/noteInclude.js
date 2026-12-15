// How a visit note is always loaded: with its medicines, in the order the doctor wrote them.
// Shared by the appointments routes (one note) and the patients routes (a patient's history).
export const noteInclude = { prescriptionItems: { orderBy: { id: 'asc' } } };
