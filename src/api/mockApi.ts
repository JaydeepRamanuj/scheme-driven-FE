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
  city: {
    title: 'City Master',
    description: 'Manage city records across all regions.',
    table: {
      columns: [
        { key: 'name',    label: 'City Name', type: 'text'   },
        { key: 'state',   label: 'State',     type: 'text'   },
        { key: 'pincode', label: 'Pincode',   type: 'number' },
        { key: 'active',  label: 'Active',    type: 'boolean'},
      ],
    },
    form: {
      fields: [
        { key: 'name',    label: 'City Name', type: 'text',    required: true },
        { key: 'state',   label: 'State',     type: 'text',    required: true },
        { key: 'pincode', label: 'Pincode',   type: 'number'                  },
        { key: 'active',  label: 'Active',    type: 'boolean'                 },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  state: {
    title: 'State Master',
    description: 'Manage state / province records.',
    table: {
      columns: [
        { key: 'name',    label: 'State Name', type: 'text'   },
        { key: 'country', label: 'Country',    type: 'text'   },
        { key: 'code',    label: 'State Code', type: 'text'   },
        { key: 'active',  label: 'Active',     type: 'boolean'},
      ],
    },
    form: {
      fields: [
        { key: 'name',    label: 'State Name', type: 'text', required: true },
        { key: 'country', label: 'Country',    type: 'text', required: true },
        { key: 'code',    label: 'State Code', type: 'text'                 },
        { key: 'active',  label: 'Active',     type: 'boolean'              },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  country: {
    title: 'Country Master',
    description: 'Manage country records and ISO codes.',
    table: {
      columns: [
        { key: 'name',       label: 'Country Name', type: 'text'   },
        { key: 'iso2',       label: 'ISO-2',        type: 'text'   },
        { key: 'iso3',       label: 'ISO-3',        type: 'text'   },
        { key: 'population', label: 'Population',   type: 'number' },
        { key: 'active',     label: 'Active',       type: 'boolean'},
      ],
    },
    form: {
      fields: [
        { key: 'name',       label: 'Country Name', type: 'text',   required: true },
        { key: 'iso2',       label: 'ISO-2',        type: 'text',   required: true },
        { key: 'iso3',       label: 'ISO-3',        type: 'text'                   },
        { key: 'population', label: 'Population',   type: 'number'                 },
        { key: 'active',     label: 'Active',       type: 'boolean'                },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  product: {
    title: 'Product Master',
    description: 'Manage products in the catalogue.',
    table: {
      columns: [
        { key: 'name',        label: 'Product Name', type: 'text'    },
        { key: 'category',    label: 'Category',     type: 'text'    },
        { key: 'price',       label: 'Price (₹)',    type: 'number'  },
        { key: 'inStock',     label: 'In Stock',     type: 'boolean' },
        { key: 'addedOn',     label: 'Added On',     type: 'date'    },
      ],
    },
    form: {
      fields: [
        { key: 'name',     label: 'Product Name', type: 'text',   required: true },
        { key: 'category', label: 'Category',     type: 'text',   required: true },
        { key: 'price',    label: 'Price (₹)',    type: 'number'                 },
        { key: 'inStock',  label: 'In Stock',     type: 'boolean'                },
        { key: 'addedOn',  label: 'Added On',     type: 'date'                   },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },

  employee: {
    title: 'Employee Master',
    description: 'Manage employee directory.',
    table: {
      columns: [
        { key: 'name',       label: 'Full Name',    type: 'text'    },
        { key: 'department', label: 'Department',   type: 'text'    },
        { key: 'salary',     label: 'Salary (₹)',   type: 'number'  },
        { key: 'active',     label: 'Active',       type: 'boolean' },
        { key: 'joinedOn',   label: 'Joined On',    type: 'date'    },
      ],
    },
    form: {
      fields: [
        { key: 'name',       label: 'Full Name',  type: 'text',   required: true },
        { key: 'department', label: 'Department', type: 'text',   required: true },
        { key: 'salary',     label: 'Salary (₹)', type: 'number'                 },
        { key: 'active',     label: 'Active',     type: 'boolean'                },
        { key: 'joinedOn',   label: 'Joined On',  type: 'date'                   },
      ],
    },
    actions: ['create', 'edit', 'delete'],
  },
};

export async function getStructure(key: string): Promise<StructureDef> {
  await randomDelay();
  const structure = STRUCTURE_DATA[key];
  if (!structure) throw new Error(`No structure found for key: ${key}`);
  return { ...structure };
}

// ─── Data API ─────────────────────────────────────────────────────────────────

const SEED_DATA: Record<string, DataRecord[]> = {
  city: [
    { id: 1, name: 'Mumbai',    state: 'Maharashtra',    pincode: 400001, active: true  },
    { id: 2, name: 'Pune',      state: 'Maharashtra',    pincode: 411001, active: true  },
    { id: 3, name: 'Chennai',   state: 'Tamil Nadu',     pincode: 600001, active: true  },
    { id: 4, name: 'Hyderabad', state: 'Telangana',      pincode: 500001, active: false },
    { id: 5, name: 'Kolkata',   state: 'West Bengal',    pincode: 700001, active: true  },
  ],
  state: [
    { id: 1, name: 'Maharashtra',  country: 'India', code: 'MH', active: true  },
    { id: 2, name: 'Tamil Nadu',   country: 'India', code: 'TN', active: true  },
    { id: 3, name: 'Telangana',    country: 'India', code: 'TS', active: true  },
    { id: 4, name: 'West Bengal',  country: 'India', code: 'WB', active: false },
    { id: 5, name: 'Karnataka',    country: 'India', code: 'KA', active: true  },
  ],
  country: [
    { id: 1, name: 'India',          iso2: 'IN', iso3: 'IND', population: 1428627663, active: true  },
    { id: 2, name: 'United States',  iso2: 'US', iso3: 'USA', population:  335893238, active: true  },
    { id: 3, name: 'United Kingdom', iso2: 'GB', iso3: 'GBR', population:   67326569, active: true  },
    { id: 4, name: 'Germany',        iso2: 'DE', iso3: 'DEU', population:   83294633, active: false },
    { id: 5, name: 'Japan',          iso2: 'JP', iso3: 'JPN', population:  123294513, active: true  },
  ],
  product: [
    { id: 1, name: 'Laptop Pro',   category: 'Electronics', price: 85000, inStock: true,  addedOn: '2024-01-15' },
    { id: 2, name: 'Wireless Bud', category: 'Audio',       price: 4999,  inStock: true,  addedOn: '2024-03-10' },
    { id: 3, name: 'USB-C Hub',    category: 'Accessories', price: 1499,  inStock: false, addedOn: '2023-11-22' },
    { id: 4, name: 'Mechanical KB',category: 'Peripherals', price: 7500,  inStock: true,  addedOn: '2024-02-20' },
    { id: 5, name: 'Webcam 4K',    category: 'Video',       price: 8999,  inStock: false, addedOn: '2024-05-01' },
  ],
  employee: [
    { id: 1, name: 'Arun Sharma',   department: 'Engineering', salary: 120000, active: true,  joinedOn: '2021-06-01' },
    { id: 2, name: 'Priya Nair',    department: 'Design',      salary:  90000, active: true,  joinedOn: '2022-01-15' },
    { id: 3, name: 'Rahul Verma',   department: 'Engineering', salary: 130000, active: false, joinedOn: '2020-09-10' },
    { id: 4, name: 'Sneha Patel',   department: 'Marketing',   salary:  75000, active: true,  joinedOn: '2023-03-20' },
    { id: 5, name: 'Kiran Mehra',   department: 'HR',          salary:  65000, active: true,  joinedOn: '2022-07-05' },
  ],
};

export async function getData(entity: string): Promise<DataRecord[]> {
  await randomDelay();
  const data = SEED_DATA[entity];
  if (!data) return [];
  return data.map((r) => ({ ...r }));
}
