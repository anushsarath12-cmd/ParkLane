export interface VehicleCatalogItem {
  name: string;
  models: string[];
}

export interface VehicleTypeOption {
  value: string;
  label: string;
  category: string;
  icon: string;
  lengthCm: number;
  widthCm: number;
  brands: VehicleCatalogItem[];
}

export const VEHICLE_TYPE_CATALOG: VehicleTypeOption[] = [
  {
    value: 'TWO_WHEELER',
    label: 'Two Wheeler',
    category: 'Bike / Scooter',
    icon: '🏍️',
    lengthCm: 220,
    widthCm: 80,
    brands: [
      { name: 'Honda', models: ['Activa 6G', 'Shine 125', 'Unicorn', 'SP 125', 'Dio', 'CB350'] },
      { name: 'Yamaha', models: ['MT-15 V2', 'YZF R15 V4', 'FZ-S FI', 'Aerox 155', 'RayZR 125'] },
      { name: 'TVS', models: ['Jupiter 110', 'Apache RTR 160 4V', 'Apache RR 310', 'Raider 125', 'Ntorq 125', 'iQube'] },
      { name: 'Bajaj', models: ['Pulsar NS200', 'Pulsar 150', 'Pulsar N160', 'Dominar 400', 'Platina 110', 'Chetak EV'] },
      { name: 'Royal Enfield', models: ['Classic 350', 'Hunter 350', 'Bullet 350', 'Meteor 350', 'Himalayan 450', 'Continental GT 650'] },
      { name: 'Suzuki', models: ['Access 125', 'Burgman Street 125', 'Gixxer SF 250', 'Avenis 125'] },
      { name: 'Hero', models: ['Splendor Plus', 'HF Deluxe', 'Passion XTEC', 'Glamour', 'Xpulse 200 4V', 'Vida V1'] },
      { name: 'KTM', models: ['Duke 200', 'Duke 250', 'Duke 390', 'RC 200', 'RC 390', '390 Adventure'] },
      { name: 'Ather', models: ['450X Gen 3', '450S', 'Rizta'] },
      { name: 'Ola Electric', models: ['S1 Pro Gen 2', 'S1 Air', 'S1 X+'] },
      { name: 'Other', models: ['Other'] }
    ]
  },
  {
    value: 'THREE_WHEELER',
    label: 'Three Wheeler',
    category: 'Auto / Cargo 3W',
    icon: '🛺',
    lengthCm: 280,
    widthCm: 130,
    brands: [
      { name: 'Bajaj', models: ['RE Compact', 'RE Maxima', 'Maxima Cargo', 'Compact RE Diesel'] },
      { name: 'Piaggio', models: ['Ape Auto DX', 'Ape City Plus', 'Ape E-City FX Max', 'Ape Xtra LDX'] },
      { name: 'TVS', models: ['King Deluxe', 'King Duramax', 'King Kargo'] },
      { name: 'Mahindra', models: ['Treo E-Rickshaw', 'Alfa DX', 'Alfa Load', 'Zor Grand'] },
      { name: 'Atul', models: ['Gem Paxx', 'Gem Cargo', 'Elite Plus', 'Rik Petrol'] },
      { name: 'Other', models: ['Other'] }
    ]
  },
  {
    value: 'FOUR_WHEELER',
    label: 'Four Wheeler',
    category: 'Sedan / Hatchback',
    icon: '🚗',
    lengthCm: 440,
    widthCm: 175,
    brands: [
      { name: 'Maruti Suzuki', models: ['Swift', 'Baleno', 'Dzire', 'WagonR', 'Alto K10', 'Ciaz', 'Ignis'] },
      { name: 'Hyundai', models: ['i20', 'Grand i10 Nios', 'Verna', 'Aura'] },
      { name: 'Tata', models: ['Tiago', 'Altroz', 'Tigor', 'Tiago EV'] },
      { name: 'Honda', models: ['City 5th Gen', 'Amaze', 'City e:HEV'] },
      { name: 'Toyota', models: ['Glanza', 'Camry Hybrid'] },
      { name: 'Volkswagen', models: ['Virtus', 'Polo'] },
      { name: 'Skoda', models: ['Slavia', 'Superb'] },
      { name: 'Renault', models: ['Kwid', 'Triber'] },
      { name: 'BMW', models: ['3 Series Gran Limousine', '5 Series', '2 Series Gran Coupe'] },
      { name: 'Mercedes-Benz', models: ['C-Class', 'E-Class', 'A-Class Limousine'] },
      { name: 'Audi', models: ['A4', 'A6'] },
      { name: 'Other', models: ['Other'] }
    ]
  },
  {
    value: 'SUV',
    label: 'SUV',
    category: 'Compact & Full-size SUV',
    icon: '🚙',
    lengthCm: 480,
    widthCm: 190,
    brands: [
      { name: 'Mahindra', models: ['Thar', 'Scorpio-N', 'Scorpio Classic', 'XUV 3XO', 'XUV700', 'Bolero Neo'] },
      { name: 'Tata', models: ['Nexon', 'Punch', 'Harrier', 'Safari', 'Curvv'] },
      { name: 'Hyundai', models: ['Creta', 'Venue', 'Alcazar', 'Tucson', 'Exter'] },
      { name: 'Kia', models: ['Seltos', 'Sonet', 'Carens', 'EV6'] },
      { name: 'Maruti Suzuki', models: ['Brezza', 'Grand Vitara', 'Fronx', 'Jimny'] },
      { name: 'Toyota', models: ['Fortuner', 'Urban Cruiser Hyryder', 'Innova Crysta', 'Innova Hycross', 'Hilux'] },
      { name: 'MG', models: ['Hector', 'Astor', 'ZS EV', 'Gloster'] },
      { name: 'Volkswagen', models: ['Taigun', 'Tiguan'] },
      { name: 'Skoda', models: ['Kushaq', 'Kodiaq'] },
      { name: 'BMW', models: ['X1', 'X3', 'X5', 'X7'] },
      { name: 'Mercedes-Benz', models: ['GLA', 'GLC', 'GLE', 'GLS'] },
      { name: 'Audi', models: ['Q3', 'Q5', 'Q7'] },
      { name: 'Other', models: ['Other'] }
    ]
  },
  {
    value: 'VAN',
    label: 'Van',
    category: 'Passenger & Commercial Van',
    icon: '🚐',
    lengthCm: 510,
    widthCm: 195,
    brands: [
      { name: 'Force Motors', models: ['Traveller 3050', 'Traveller 3350', 'Urbania 3615', 'Trax Cruiser'] },
      { name: 'Tata', models: ['Winger Tourist', 'Winger Cargo', 'Magic Express'] },
      { name: 'Mahindra', models: ['Supro Van', 'Supro Profit Truck Mini Van'] },
      { name: 'Toyota', models: ['Vellfire', 'Hiace'] },
      { name: 'Ashok Leyland', models: ['Bada Dost Passenger', 'MiTR'] },
      { name: 'Other', models: ['Other'] }
    ]
  },
  {
    value: 'PICKUP_TRUCK',
    label: 'Pickup Truck',
    category: 'Utility & Double-Cab',
    icon: '🛻',
    lengthCm: 535,
    widthCm: 190,
    brands: [
      { name: 'Isuzu', models: ['D-Max V-Cross', 'D-Max Regular Cab', 'Hi-Lander'] },
      { name: 'Toyota', models: ['Hilux Double Cab 4x4'] },
      { name: 'Mahindra', models: ['Bolero Maxi Truck Plus', 'Bolero Camper 4x4', 'Bolero Pik-Up ExtraLong'] },
      { name: 'Tata', models: ['Yodha 2.0', 'Yodha Crew Cab', 'Intra V50'] },
      { name: 'Ashok Leyland', models: ['Bada Dost i4', 'Dost Strong'] },
      { name: 'Other', models: ['Other'] }
    ]
  },
  {
    value: 'HEAVY_VEHICLE',
    label: 'Heavy Vehicle',
    category: 'Truck / Bus / Heavy Hauler',
    icon: '🚚',
    lengthCm: 900,
    widthCm: 250,
    brands: [
      { name: 'Tata Motors', models: ['Signa 2823.K', 'Signa 4825.TK', 'Prima 5530.S', 'Ultra T.16'] },
      { name: 'Ashok Leyland', models: ['AVTR 2820-6x2', 'Ecomet 1215 HE', 'Captain 2828 T', 'Partner 6 Tyre'] },
      { name: 'Eicher', models: ['Pro 3019', 'Pro 6028', 'Pro 2049', 'Pro 8028XM'] },
      { name: 'BharatBenz', models: ['2823R', '3528R', '1617R', '5528T'] },
      { name: 'Volvo', models: ['FH16 750', 'FMX 460 Tipper', 'FM 420 4x2'] },
      { name: 'Scania', models: ['G500 XT Heavy Tipper', 'R500 6x4 Heavy Puller'] },
      { name: 'Other', models: ['Other'] }
    ]
  },
  {
    value: 'OTHER',
    label: 'Other',
    category: 'Custom / Specialized',
    icon: '🚜',
    lengthCm: 450,
    widthCm: 180,
    brands: [
      { name: 'Custom Brand', models: ['Custom Model'] },
      { name: 'Other', models: ['Other'] }
    ]
  }
];

export const OWNERSHIP_TYPES = [
  { value: 'Self-Owned', label: 'Self-Owned' },
  { value: 'Family-Owned', label: 'Family-Owned' },
  { value: 'Company-Owned', label: 'Company-Owned' },
  { value: 'Other', label: 'Other' }
];

export const formatPlateNumber = (val: string): string => {
  return val.trim().toUpperCase();
};

export const isValidPlateNumber = (plate: string): boolean => {
  const cleaned = plate.trim().toUpperCase();
  if (cleaned.length < 2 || cleaned.length > 32) return false;
  // Flexible regional validator: alphanumeric, dashes, spaces
  const pattern = /^[A-Z0-9]{1,4}([- ]?[A-Z0-9]+)*$/;
  return pattern.test(cleaned);
};
