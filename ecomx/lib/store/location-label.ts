/** "Area, District" label for a resolved delivery area. */
export function formatAreaSearchLabel(area: { name: string; districtName?: string }): string {
  return area.districtName ? `${area.name}, ${area.districtName}` : area.name;
}
