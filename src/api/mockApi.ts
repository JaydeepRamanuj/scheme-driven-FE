import type { OverviewItem, StructureDef, DataRecord } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));
const randomDelay = () => delay(500 + Math.random() * 300);

// ─── Overview API ─────────────────────────────────────────────────────────────

const OVERVIEW_DATA: OverviewItem[] = [
  { id: 'city',     title: 'City Master',     path: '/masters/city',     structureKey: 'city'     },
  { id: 'state',    title: 'State Master',    path: '/masters/state',    structureKey: 'state'    },
  { id: 'country',  title: 'Country Master',  path: '/masters/country',  structureKey: 'country'  },
  { id: 'product',  title: 'Product Master',  path: '/masters/product',  structureKey: 'product'  },
  { id: 'employee', title: 'Employee Master', path: '/masters/employee', structureKey: 'employee' },
];

export async function getOverview(): Promise<OverviewItem[]> {
  await randomDelay();
  return [...OVERVIEW_DATA];
}

// ─── Structure API ────────────────────────────────────────────────────────────

const STRUCTURE_DATA: Record<string, StructureDef> = {

  // ── City ─────────────────────────────────────────────────────────────────
  city: {
    title: 'City Master',
    description: 'Manage city records across all regions.',
    table: {
      // Default: only show 3 columns — schema builder can expand this
      columns: [
        { key: 'name',    label: 'City Name', type: 'text'   },
        { key: 'state',   label: 'State',     type: 'text'   },
        { key: 'active',  label: 'Active',    type: 'boolean'},
      ],
    },
    allAvailableColumns: [
      { key: 'name',        label: 'City Name',    type: 'text'    },
      { key: 'state',       label: 'State',        type: 'text'    },
      { key: 'pincode',     label: 'Pincode',      type: 'number'  },
      { key: 'active',      label: 'Active',       type: 'boolean' },
      { key: 'timezone',    label: 'Timezone',     type: 'text'    },
      { key: 'latitude',    label: 'Latitude',     type: 'number'  },
      { key: 'longitude',   label: 'Longitude',    type: 'number'  },
      { key: 'foundedYear', label: 'Founded Year', type: 'number'  },
      { key: 'areaSqKm',    label: 'Area (sq km)', type: 'number'  },
      { key: 'createdOn',   label: 'Created On',   type: 'date'    },
    ],
    form: {
      fields: [
        { key: 'name',        label: 'City Name',    type: 'text',    required: true },
        { key: 'state',       label: 'State',        type: 'text',    required: true },
        { key: 'pincode',     label: 'Pincode',      type: 'number'                  },
        { key: 'active',      label: 'Active',       type: 'boolean'                 },
        { key: 'timezone',    label: 'Timezone',     type: 'text'                    },
        { key: 'latitude',    label: 'Latitude',     type: 'number'                  },
        { key: 'longitude',   label: 'Longitude',    type: 'number'                  },
        { key: 'foundedYear', label: 'Founded Year', type: 'number'                  },
        { key: 'areaSqKm',    label: 'Area (sq km)', type: 'number'                  },
        { key: 'createdOn',   label: 'Created On',   type: 'date'                    },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  // ── State ─────────────────────────────────────────────────────────────────
  state: {
    title: 'State Master',
    description: 'Manage state / province records.',
    table: {
      columns: [
        { key: 'name',    label: 'State Name', type: 'text'   },
        { key: 'country', label: 'Country',    type: 'text'   },
        { key: 'active',  label: 'Active',     type: 'boolean'},
      ],
    },
    allAvailableColumns: [
      { key: 'name',        label: 'State Name',    type: 'text'    },
      { key: 'country',     label: 'Country',       type: 'text'    },
      { key: 'code',        label: 'State Code',    type: 'text'    },
      { key: 'active',      label: 'Active',        type: 'boolean' },
      { key: 'capital',     label: 'Capital City',  type: 'text'    },
      { key: 'population',  label: 'Population',    type: 'number'  },
      { key: 'areaSqKm',    label: 'Area (sq km)',  type: 'number'  },
      { key: 'language',    label: 'Language',      type: 'text'    },
      { key: 'gdp',         label: 'GDP (₹ Cr)',    type: 'number'  },
      { key: 'createdOn',   label: 'Created On',    type: 'date'    },
    ],
    form: {
      fields: [
        { key: 'name',       label: 'State Name',   type: 'text',    required: true },
        { key: 'country',    label: 'Country',      type: 'text',    required: true },
        { key: 'code',       label: 'State Code',   type: 'text'                    },
        { key: 'active',     label: 'Active',       type: 'boolean'                 },
        { key: 'capital',    label: 'Capital City', type: 'text'                    },
        { key: 'population', label: 'Population',   type: 'number'                  },
        { key: 'areaSqKm',   label: 'Area (sq km)', type: 'number'                  },
        { key: 'language',   label: 'Language',     type: 'text'                    },
        { key: 'gdp',        label: 'GDP (₹ Cr)',   type: 'number'                  },
        { key: 'createdOn',  label: 'Created On',   type: 'date'                    },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  // ── Country ───────────────────────────────────────────────────────────────
  country: {
    title: 'Country Master',
    description: 'Manage country records and ISO codes.',
    table: {
      columns: [
        { key: 'name', label: 'Country Name', type: 'text'    },
        { key: 'iso2', label: 'ISO-2',        type: 'text'    },
        { key: 'active', label: 'Active',     type: 'boolean' },
      ],
    },
    allAvailableColumns: [
      { key: 'name',           label: 'Country Name',   type: 'text'    },
      { key: 'iso2',           label: 'ISO-2',          type: 'text'    },
      { key: 'iso3',           label: 'ISO-3',          type: 'text'    },
      { key: 'population',     label: 'Population',     type: 'number'  },
      { key: 'active',         label: 'Active',         type: 'boolean' },
      { key: 'capital',        label: 'Capital',        type: 'text'    },
      { key: 'currency',       label: 'Currency',       type: 'text'    },
      { key: 'continent',      label: 'Continent',      type: 'text'    },
      { key: 'gdpUsd',         label: 'GDP (USD B)',    type: 'number'  },
      { key: 'independenceOn', label: 'Independence',   type: 'date'    },
    ],
    form: {
      fields: [
        { key: 'name',           label: 'Country Name', type: 'text',   required: true },
        { key: 'iso2',           label: 'ISO-2',        type: 'text',   required: true },
        { key: 'iso3',           label: 'ISO-3',        type: 'text'                   },
        { key: 'population',     label: 'Population',   type: 'number'                 },
        { key: 'active',         label: 'Active',       type: 'boolean'                },
        { key: 'capital',        label: 'Capital',      type: 'text'                   },
        { key: 'currency',       label: 'Currency',     type: 'text'                   },
        { key: 'continent',      label: 'Continent',    type: 'text'                   },
        { key: 'gdpUsd',         label: 'GDP (USD B)',  type: 'number'                 },
        { key: 'independenceOn', label: 'Independence', type: 'date'                   },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  // ── Product ───────────────────────────────────────────────────────────────
  product: {
    title: 'Product Master',
    description: 'Manage products in the catalogue.',
    table: {
      columns: [
        { key: 'name',     label: 'Product Name', type: 'text'   },
        { key: 'category', label: 'Category',     type: 'text'   },
        { key: 'price',    label: 'Price (₹)',    type: 'number' },
      ],
    },
    allAvailableColumns: [
      { key: 'name',        label: 'Product Name', type: 'text'    },
      { key: 'category',    label: 'Category',     type: 'text'    },
      { key: 'brand',       label: 'Brand',        type: 'text'    },
      { key: 'price',       label: 'Price (₹)',    type: 'number'  },
      { key: 'mrp',         label: 'MRP (₹)',      type: 'number'  },
      { key: 'inStock',     label: 'In Stock',     type: 'boolean' },
      { key: 'stockCount',  label: 'Stock Count',  type: 'number'  },
      { key: 'sku',         label: 'SKU',          type: 'text'    },
      { key: 'rating',      label: 'Rating',       type: 'number'  },
      { key: 'addedOn',     label: 'Added On',     type: 'date'    },
    ],
    form: {
      fields: [
        { key: 'name',       label: 'Product Name', type: 'text',   required: true },
        { key: 'category',   label: 'Category',     type: 'text',   required: true },
        { key: 'brand',      label: 'Brand',        type: 'text'                   },
        { key: 'price',      label: 'Price (₹)',    type: 'number'                 },
        { key: 'mrp',        label: 'MRP (₹)',      type: 'number'                 },
        { key: 'inStock',    label: 'In Stock',     type: 'boolean'                },
        { key: 'stockCount', label: 'Stock Count',  type: 'number'                 },
        { key: 'sku',        label: 'SKU',          type: 'text'                   },
        { key: 'rating',     label: 'Rating',       type: 'number'                 },
        { key: 'addedOn',    label: 'Added On',     type: 'date'                   },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  // ── Employee ──────────────────────────────────────────────────────────────
  employee: {
    title: 'Employee Master',
    description: 'Manage employee directory.',
    table: {
      columns: [
        { key: 'name',       label: 'Full Name',  type: 'text'    },
        { key: 'department', label: 'Department', type: 'text'    },
        { key: 'active',     label: 'Active',     type: 'boolean' },
      ],
    },
    allAvailableColumns: [
      { key: 'name',       label: 'Full Name',   type: 'text'    },
      { key: 'email',      label: 'Email',       type: 'text'    },
      { key: 'phone',      label: 'Phone',       type: 'text'    },
      { key: 'department', label: 'Department',  type: 'text'    },
      { key: 'role',       label: 'Role',        type: 'text'    },
      { key: 'salary',     label: 'Salary (₹)',  type: 'number'  },
      { key: 'active',     label: 'Active',      type: 'boolean' },
      { key: 'joinedOn',   label: 'Joined On',   type: 'date'    },
      { key: 'location',   label: 'Location',    type: 'text'    },
      { key: 'experience', label: 'Exp (yrs)',   type: 'number'  },
    ],
    form: {
      fields: [
        { key: 'name',       label: 'Full Name',  type: 'text',   required: true },
        { key: 'email',      label: 'Email',      type: 'text',   required: true },
        { key: 'phone',      label: 'Phone',      type: 'text'                   },
        { key: 'department', label: 'Department', type: 'text',   required: true },
        { key: 'role',       label: 'Role',       type: 'text'                   },
        { key: 'salary',     label: 'Salary (₹)', type: 'number'                 },
        { key: 'active',     label: 'Active',     type: 'boolean'                },
        { key: 'joinedOn',   label: 'Joined On',  type: 'date'                   },
        { key: 'location',   label: 'Location',   type: 'text'                   },
        { key: 'experience', label: 'Exp (yrs)',  type: 'number'                 },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },
};

export async function getStructure(key: string): Promise<StructureDef> {
  await randomDelay();
  const structure = STRUCTURE_DATA[key];
  if (!structure) throw new Error(`No structure found for key: ${key}`);
  return JSON.parse(JSON.stringify(structure)); // deep clone
}

// ─── Data API ─────────────────────────────────────────────────────────────────
// All entities now have full rich seed data across all available fields

const SEED_DATA: Record<string, DataRecord[]> = {

  city: [
    { id: 1, name: 'Mumbai',    state: 'Maharashtra', pincode: 400001, active: true,  timezone: 'IST+5:30', latitude: 19.07,  longitude: 72.87,  foundedYear: 1507, areaSqKm: 603,   createdOn: '2024-01-01' },
    { id: 2, name: 'Pune',      state: 'Maharashtra', pincode: 411001, active: true,  timezone: 'IST+5:30', latitude: 18.52,  longitude: 73.85,  foundedYear: 1600, areaSqKm: 331,   createdOn: '2024-01-02' },
    { id: 3, name: 'Chennai',   state: 'Tamil Nadu',  pincode: 600001, active: true,  timezone: 'IST+5:30', latitude: 13.08,  longitude: 80.27,  foundedYear: 1639, areaSqKm: 426,   createdOn: '2024-01-03' },
    { id: 4, name: 'Hyderabad', state: 'Telangana',   pincode: 500001, active: false, timezone: 'IST+5:30', latitude: 17.38,  longitude: 78.48,  foundedYear: 1591, areaSqKm: 650,   createdOn: '2024-01-04' },
    { id: 5, name: 'Kolkata',   state: 'West Bengal', pincode: 700001, active: true,  timezone: 'IST+5:30', latitude: 22.57,  longitude: 88.36,  foundedYear: 1690, areaSqKm: 185,   createdOn: '2024-01-05' },
    { id: 6, name: 'Bengaluru', state: 'Karnataka',   pincode: 560001, active: true,  timezone: 'IST+5:30', latitude: 12.97,  longitude: 77.59,  foundedYear: 1537, areaSqKm: 741,   createdOn: '2024-01-06' },
    { id: 7, name: 'Ahmedabad', state: 'Gujarat',     pincode: 380001, active: true,  timezone: 'IST+5:30', latitude: 23.02,  longitude: 72.57,  foundedYear: 1411, areaSqKm: 464,   createdOn: '2024-01-07' },
  ],

  state: [
    { id: 1, name: 'Maharashtra',  country: 'India', code: 'MH', active: true,  capital: 'Mumbai',     population: 122153000, areaSqKm: 307713, language: 'Marathi', gdp: 3400000, createdOn: '2024-01-01' },
    { id: 2, name: 'Tamil Nadu',   country: 'India', code: 'TN', active: true,  capital: 'Chennai',    population:  77841267, areaSqKm: 130058, language: 'Tamil',   gdp: 2300000, createdOn: '2024-01-02' },
    { id: 3, name: 'Telangana',    country: 'India', code: 'TS', active: true,  capital: 'Hyderabad',  population:  35003674, areaSqKm:  112077, language: 'Telugu', gdp: 1100000, createdOn: '2024-01-03' },
    { id: 4, name: 'West Bengal',  country: 'India', code: 'WB', active: false, capital: 'Kolkata',    population:  99609303, areaSqKm:   88752, language: 'Bengali',gdp:  900000, createdOn: '2024-01-04' },
    { id: 5, name: 'Karnataka',    country: 'India', code: 'KA', active: true,  capital: 'Bengaluru',  population:  67562686, areaSqKm:  191791, language: 'Kannada',gdp: 2500000, createdOn: '2024-01-05' },
    { id: 6, name: 'Gujarat',      country: 'India', code: 'GJ', active: true,  capital: 'Gandhinagar',population:  63872399, areaSqKm:  196024, language: 'Gujarati',gdp:2200000, createdOn: '2024-01-06' },
    { id: 7, name: 'Rajasthan',    country: 'India', code: 'RJ', active: true,  capital: 'Jaipur',     population:  81032689, areaSqKm:  342239, language: 'Hindi',  gdp:  850000, createdOn: '2024-01-07' },
  ],

  country: [
    { id: 1, name: 'India',          iso2: 'IN', iso3: 'IND', population: 1428627663, active: true,  capital: 'New Delhi',      currency: 'INR', continent: 'Asia',    gdpUsd: 3737,  independenceOn: '1947-08-15' },
    { id: 2, name: 'United States',  iso2: 'US', iso3: 'USA', population:  335893238, active: true,  capital: 'Washington D.C.', currency: 'USD', continent: 'Americas',gdpUsd: 27360, independenceOn: '1776-07-04' },
    { id: 3, name: 'United Kingdom', iso2: 'GB', iso3: 'GBR', population:   67326569, active: true,  capital: 'London',          currency: 'GBP', continent: 'Europe',  gdpUsd: 3079,  independenceOn: '1801-01-01' },
    { id: 4, name: 'Germany',        iso2: 'DE', iso3: 'DEU', population:   83294633, active: false, capital: 'Berlin',          currency: 'EUR', continent: 'Europe',  gdpUsd: 4430,  independenceOn: '1871-01-18' },
    { id: 5, name: 'Japan',          iso2: 'JP', iso3: 'JPN', population:  123294513, active: true,  capital: 'Tokyo',           currency: 'JPY', continent: 'Asia',    gdpUsd: 4231,  independenceOn: '0660-02-11' },
    { id: 6, name: 'Australia',      iso2: 'AU', iso3: 'AUS', population:   26439111, active: true,  capital: 'Canberra',        currency: 'AUD', continent: 'Oceania', gdpUsd: 1693,  independenceOn: '1901-01-01' },
    { id: 7, name: 'Canada',         iso2: 'CA', iso3: 'CAN', population:   38781292, active: true,  capital: 'Ottawa',          currency: 'CAD', continent: 'Americas',gdpUsd: 2140,  independenceOn: '1867-07-01' },
  ],

  product: [
    { id: 1, name: 'Laptop Pro',    category: 'Electronics', brand: 'TechX',   price: 85000, mrp: 95000,  inStock: true,  stockCount: 42,  sku: 'TX-LP-001', rating: 4.5, addedOn: '2024-01-15' },
    { id: 2, name: 'Wireless Buds', category: 'Audio',       brand: 'SoundWv', price:  4999, mrp:  6000,  inStock: true,  stockCount: 210, sku: 'SW-WB-002', rating: 4.2, addedOn: '2024-03-10' },
    { id: 3, name: 'USB-C Hub',     category: 'Accessories', brand: 'LinkIt',  price:  1499, mrp:  1999,  inStock: false, stockCount: 0,   sku: 'LI-UH-003', rating: 3.9, addedOn: '2023-11-22' },
    { id: 4, name: 'Mechanical KB', category: 'Peripherals', brand: 'TypeMst', price:  7500, mrp:  9000,  inStock: true,  stockCount: 75,  sku: 'TM-KB-004', rating: 4.7, addedOn: '2024-02-20' },
    { id: 5, name: 'Webcam 4K',     category: 'Video',       brand: 'VisionX', price:  8999, mrp: 10500,  inStock: false, stockCount: 0,   sku: 'VX-WC-005', rating: 4.1, addedOn: '2024-05-01' },
    { id: 6, name: 'Monitor 27"',   category: 'Displays',    brand: 'ClearVw', price: 22000, mrp: 25000,  inStock: true,  stockCount: 18,  sku: 'CV-MN-006', rating: 4.6, addedOn: '2024-04-12' },
    { id: 7, name: 'Ext. SSD 1TB',  category: 'Storage',     brand: 'SpeedDrv',price: 12000, mrp: 14500,  inStock: true,  stockCount: 93,  sku: 'SD-SS-007', rating: 4.4, addedOn: '2024-06-01' },
  ],

  employee: [
    { id: 1, name: 'Arun Sharma',    email: 'arun@demo.in',    phone: '9876543210', department: 'Engineering', role: 'Sr. Engineer',    salary: 120000, active: true,  joinedOn: '2021-06-01', location: 'Mumbai',    experience: 6 },
    { id: 2, name: 'Priya Nair',     email: 'priya@demo.in',   phone: '9876543211', department: 'Design',      role: 'UI Designer',     salary:  90000, active: true,  joinedOn: '2022-01-15', location: 'Pune',      experience: 4 },
    { id: 3, name: 'Rahul Verma',    email: 'rahul@demo.in',   phone: '9876543212', department: 'Engineering', role: 'Tech Lead',       salary: 150000, active: false, joinedOn: '2020-09-10', location: 'Bengaluru', experience: 8 },
    { id: 4, name: 'Sneha Patel',    email: 'sneha@demo.in',   phone: '9876543213', department: 'Marketing',   role: 'Growth Manager',  salary:  75000, active: true,  joinedOn: '2023-03-20', location: 'Chennai',   experience: 3 },
    { id: 5, name: 'Kiran Mehra',    email: 'kiran@demo.in',   phone: '9876543214', department: 'HR',          role: 'HR Executive',    salary:  65000, active: true,  joinedOn: '2022-07-05', location: 'Hyderabad', experience: 4 },
    { id: 6, name: 'Deepak Joshi',   email: 'deepak@demo.in',  phone: '9876543215', department: 'Engineering', role: 'Backend Dev',     salary: 105000, active: true,  joinedOn: '2021-11-20', location: 'Mumbai',    experience: 5 },
    { id: 7, name: 'Anjali Singh',   email: 'anjali@demo.in',  phone: '9876543216', department: 'Product',     role: 'Product Manager', salary: 135000, active: true,  joinedOn: '2020-03-01', location: 'Bengaluru', experience: 7 },
  ],
};

export async function getData(entity: string): Promise<DataRecord[]> {
  await randomDelay();
  const data = SEED_DATA[entity];
  if (!data) return [];
  return data.map((r) => ({ ...r }));
}
