export interface AmenityDefinition {
  id: string;
  name: string;
  description: string;
  iconName: 'Zap' | 'Shield' | 'Umbrella' | 'Sun' | 'Layers' | 'Lock' | 'Clock' | 'Lightbulb' | 'Accessibility' | 'Car';
  category: 'power' | 'shelter' | 'security' | 'surface' | 'convenience';
}

export const AVAILABLE_AMENITIES: AmenityDefinition[] = [
  {
    id: 'ev_charging',
    name: 'EV Charging',
    description: 'Electric vehicle charging outlet / charger available on site',
    iconName: 'Zap',
    category: 'power',
  },
  {
    id: 'covered_space',
    name: 'Covered Space',
    description: 'Canopy, carport, or indoor garage protection from weather',
    iconName: 'Umbrella',
    category: 'shelter',
  },
  {
    id: 'uncovered_space',
    name: 'Uncovered Space',
    description: 'Open-air outdoor driveway or parking pad',
    iconName: 'Sun',
    category: 'shelter',
  },
  {
    id: 'cctv_monitored',
    name: 'CCTV Monitored',
    description: '24/7 active surveillance camera for security',
    iconName: 'Shield',
    category: 'security',
  },
  {
    id: 'paved_surface',
    name: 'Paved / Asphalt Surface',
    description: 'Paved concrete, asphalt, or interlocking brick driveway',
    iconName: 'Layers',
    category: 'surface',
  },
  {
    id: 'gated_access',
    name: 'Gated & Secure Access',
    description: 'Private security gate, key fob, or access code',
    iconName: 'Lock',
    category: 'security',
  },
  {
    id: '24_7_access',
    name: '24/7 Access',
    description: 'Accessible anytime day or night without restrictions',
    iconName: 'Clock',
    category: 'convenience',
  },
  {
    id: 'well_lit',
    name: 'Well-Lit at Night',
    description: 'Equipped with floodlights or streetlights for night safety',
    iconName: 'Lightbulb',
    category: 'security',
  },
  {
    id: 'wheelchair_accessible',
    name: 'Wheelchair Accessible',
    description: 'Step-free ground level access with wide paths',
    iconName: 'Accessibility',
    category: 'convenience',
  },
  {
    id: 'suv_friendly',
    name: 'SUV / Large Vehicle Friendly',
    description: 'Extra width & height clearance for large SUVs or vans',
    iconName: 'Car',
    category: 'convenience',
  },
];

/**
 * Parses features string or string array into a clean array of amenity strings.
 */
export function parseAmenities(features?: string | string[] | null): string[] {
  if (!features) return [];
  if (Array.isArray(features)) {
    return features.map(f => String(f).trim()).filter(Boolean);
  }
  if (typeof features === 'string') {
    const trimmed = features.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map(f => String(f).trim()).filter(Boolean);
        }
      } catch {
        // Fall back to comma split
      }
    }
    return trimmed.split(',').map(f => f.trim()).filter(Boolean);
  }
  return [];
}
