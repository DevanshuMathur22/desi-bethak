export type MenuEntry = { _id: string; name: string; price: number | null; category: { _id: string; name: string; slug: string }; available: boolean; priceNeedsVerification?: boolean; nameNeedsVerification?: boolean; featured?: boolean };
const source = [
  ['Maggi', [['Plain Maggie',60],['Vegetable Maggie',70],['Paneer Maggie',90],['Cheese Maggie',90],['Special Maggie',120]]],
  ['Starter', [['Mix Pakoda',120],['Paneer Pakoda',150],['Peanut Masala',120]]],
  ['Tea / Coffee', [['Kullad Chai',20],['Kullad Hot Coffee',25]]],
  ['Shake', [['Cold Coffee',70],['Cold Coffee with Ice Cream',80],['Cold Coffee Choco',100],['Oreo Shake',90],['Kit-Kat Shake',90],['Paan Shake',90],['Rose Milk Shake',90],['Chocolate Shake',90],['Strawberry Shake',90],['Special Cold Coffee',130],['Banana Shake',80],['Mango Shake',null],['Blueberry Shake',null],['Butterscotch Shake',90],['Kiwi Shake',90],['Watermelon Shake',90],['Dry Fruit Shake',140]]],
  ['Mojito', [['Lemon Mojito',60],['Mint Mojito',80],['Watermelon Mojito',80],['Blue Lagoon Mojito',100],['Virgin Mojito',100]]],
  ['South Indian', [['Plain Dosa',80],['Masala Dosa',100],['Onion Masala Dosa',120],['Cheese Dosa',150],['Schezwan Dosa',120],['Rava Plain Dosa',150],['Rava Masala Dosa',170],['Paneer Dosa',150],['Peri-Peri Paneer Dosa',170],['Cheese Paneer Dosa',200]]],
  ['Chinese', [['Chilli Potato',120],['Honey Chilli Potato',140],['Chilli Panner',160,'name'],['Honey Chilli Panner',180,'name'],['Paneer 65',180],['Regular Chowmein',70],['Paneer Chowmein',90],['Hakka Noodles',120],['Dry Manchurian',80],['Gravy Manchurian',100],['French Fries',80],['Peri-Peri Fries',90],['Full Loaded Cheesy Fries',140]]],
  ['Pizza', [['Cheese Pizza',120],['Extra Cheese Pizza',140],['Onion Pizza',130],['Tomato Pizza',130],['Otc Pizza',150,'name'],['Paneer Pizza',170],['Peri Paneer Pizza',190],['Cheese Corn Pizza',190],['Full Loaded Pizza',240],['Farm House Pizza',280],['Desi Bethak Special',329]]],
  ['Burger', [['Regular Burger',60],['Paneer Burger',70],['Cheese Burger',70],['Panner Cheese Burger',90,'name']]],
  ['Momos', [['Veg. Steam',60],['Veg. Fried',70],['Paneer Steam',70],['Paneer Fried',80],['Gravy Momos',100],['Afghani Momos',140],['Veg Kurkure',120],['Paneer Kurkure',140],['Paneer Cheese',160]]],
  ['Patties', [['Plain Patties',20],['Masala Patties',25],['Paneer Patties',40],['Full Loaded Patties',50]]],
  ['Rolls', [['Veg. Roll',60],['Aloo Roll',60],['Chowmein Roll',70],['Paneer Roll',90],['Paneer Bhujji Roll',110,'name'],['Spring Roll',120]]],
  ['Sandwich', [['Veg. Sandwich',50],['Aloo Sandwich',50],['Paneer Sandwich',70],['Chesse Sandwich',70,'name'],['Chesse Panner Sandwich',90,'name']]],
  ['Fast Food', [['Plain Pav Bhaji',60],['Butter Pav Bhaji',80],['Extra Pav',25]]],
  ['Pasta', [['Red Sauce Pasta',120,'name'],['White Souse Pasta',140,'name'],['Mix Souse Pasta',160,'name']]],
  ['Papad / Salad', [['Roasted Papad',40],['Mix Salad',50],['Green Salad',60]]],
  ['Rice', [['Plain Rice',100],['Jeera Rice',140],['Lemon Rice',120],['Fried Rice',150]]],
  ['Raita / Lassi', [['Veg. Raita',90],['Boondi Raita',90],['Plain Curd',60],['Kullad Lassi',60]]],
  ['Ice-Cream', [['Vanilla Bowl',30],['Chocolate Bowl',40],['Mango Bowl',50],['Special Bowl',60]]],
  ['Main Course', [['Dal fry',120],['Dal Tadika',140,'name'],['Dal Makhni',160],['Sev Tamatar',140],['Chana Masala',140],['Sev Bhaji',160],['Mix Veg',150],['Aloo Jeera',120],['Dam Aloo',160],['Matar Paneer',170],['Kadhai Paneer',230],['Sahi Paneer',250,'name'],['Paneer Butter Masala',240],['Paneer Do pyaza',260],['Paneer Lababdar',270],['Paneer Bhujji',290,'name'],['Malai Kofta',280],['Kaju Curry',320]]],
  ['Roti / Bread', [['Tawa Roti',12],['Tawa Roti Butter',15],['Tandoor Roti',15],['Tandoor Roti Butter',18],['Missi Roti',30],['Missi Roti Butter',35],['Butter Tikki',15,'name']]],
  ['Breakfast', [['Aloo Paratha',80],['Aloo Paratha + Curd',100],['Moli Paratha',80,'name'],['Aloo-Pyaj Paratha',100],['Mix Paratha',100],['Gobhi Paratha',100],['Paneer Paratha',120]]]
] as const;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
export const menuCategories = source.map(([name], i) => ({ _id: (i + 1).toString(16).padStart(24, '0'), name, slug: slugify(name), active: true, sortOrder: i }));
let n = 1;
const categoryMap = new Map(menuCategories.map(c => [c.name, c]));
export const initialMenu: MenuEntry[] = source.flatMap(([category, rows]) => rows.map(row => {
  const [name, rawPrice, marker] = row as readonly [string, number | null, string?];
  const id = `1${(n++).toString(16).padStart(23, '0')}`;
  return { _id: id, name, price: rawPrice, category: categoryMap.get(category)!, available: rawPrice !== null, ...(rawPrice === null ? { priceNeedsVerification: true } : {}), ...(marker === 'name' ? { nameNeedsVerification: true } : {}), ...(['Desi Bethak Special','Paneer Butter Masala','Afghani Momos'].includes(name) ? { featured: true } : {}) };
}));
