// Each future provider can implement status() and importEntries() here.
// Manual entry remains available without connecting any external service.
export const devicePreferences = ['Manual entry', 'Interested in future connections'];
export const deviceProviders = [
  {
    id: 'manual',
    label: 'Manual entry',
    status: () => 'available',
    importEntries: async () => []
  }
];
export function deviceStatuses() {
  return deviceProviders.map(provider => ({
    id: provider.id, label: provider.label, status: provider.status()
  }));
}
