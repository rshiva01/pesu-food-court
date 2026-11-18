import type { MenuItem, Vendor } from '@/lib/types';

export const vendors: Vendor[] = [
  {
    id: 'v-dosa',
    slug: 'dosa-corner',
    name: 'Dosa Corner',
    image_url: '/images/foodImage.png',
    is_open: true,
    tagline: 'Dosas, idli, filter coffee',
    prep_minutes: 8,
  },
  {
    id: 'v-pizza',
    slug: 'slice-house',
    name: 'Slice House',
    image_url: '/images/pizza.png',
    is_open: true,
    tagline: 'Pizzas & garlic bread',
    prep_minutes: 12,
  },
  {
    id: 'v-chaat',
    slug: 'chaat-street',
    name: 'Chaat Street',
    image_url: '/images/foodImage.png',
    is_open: true,
    tagline: 'Pani puri, bhel, masala puri',
    prep_minutes: 5,
  },
  {
    id: 'v-juice',
    slug: 'juice-bar',
    name: 'Juice Bar',
    image_url: '/images/foodImage.png',
    is_open: false,
    tagline: 'Fresh juices & shakes',
    prep_minutes: 4,
  },
];

const item = (
  vendor_id: string,
  id: string,
  name: string,
  rupees: number,
  category: string,
  extra: Partial<MenuItem> = {},
): MenuItem => ({
  id,
  vendor_id,
  name,
  price_paise: rupees * 100,
  category,
  is_available: true,
  is_veg: true,
  ...extra,
});

export const menus: Record<string, MenuItem[]> = {
  'v-dosa': [
    item('v-dosa', 'd1', 'Masala Dosa', 60, 'Dosa', {
      description: 'Crisp dosa, potato palya, chutney & sambar',
    }),
    item('v-dosa', 'd2', 'Plain Dosa', 45, 'Dosa'),
    item('v-dosa', 'd3', 'Onion Uttapam', 65, 'Dosa'),
    item('v-dosa', 'd4', 'Idli Vada', 50, 'Tiffin', {
      description: '2 idli + 1 vada',
    }),
    item('v-dosa', 'd5', 'Kesari Bath', 35, 'Tiffin', { is_available: false }),
    item('v-dosa', 'd6', 'Filter Coffee', 20, 'Drinks'),
    item('v-dosa', 'd7', 'Masala Chai', 15, 'Drinks'),
  ],
  'v-pizza': [
    item('v-pizza', 'p1', 'Margherita', 120, 'Pizza'),
    item('v-pizza', 'p2', 'Paneer Tikka Pizza', 160, 'Pizza'),
    item('v-pizza', 'p3', 'Chicken Pepperoni', 180, 'Pizza', {
      is_veg: false,
    }),
    item('v-pizza', 'p4', 'Garlic Bread', 70, 'Sides'),
    item('v-pizza', 'p5', 'Cold Coffee', 60, 'Drinks'),
  ],
  'v-chaat': [
    item('v-chaat', 'c1', 'Pani Puri', 30, 'Chaat'),
    item('v-chaat', 'c2', 'Masala Puri', 40, 'Chaat'),
    item('v-chaat', 'c3', 'Bhel Puri', 40, 'Chaat'),
    item('v-chaat', 'c4', 'Sev Puri', 45, 'Chaat'),
  ],
  'v-juice': [
    item('v-juice', 'j1', 'Watermelon Juice', 40, 'Juices'),
    item('v-juice', 'j2', 'Oreo Shake', 80, 'Shakes'),
  ],
};

export const tokenPrefix: Record<string, string> = {
  'v-dosa': 'DOS',
  'v-pizza': 'SLC',
  'v-chaat': 'CHT',
  'v-juice': 'JCE',
};
