import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import User from './models/User.js';

const img = (seed) => `https://picsum.photos/seed/${seed}/600/450`;

const products = [
  { name: 'Wireless Headphones', category: 'Electronics', price: 89.99, stock: 25, image: img('headphones'), description: 'Over-ear Bluetooth headphones with active noise cancellation and 30-hour battery life.' },
  { name: 'Smart Watch', category: 'Electronics', price: 149.0, stock: 15, image: img('smartwatch'), description: 'Fitness tracking, heart-rate monitor, notifications and a 7-day battery.' },
  { name: 'Mechanical Keyboard', category: 'Electronics', price: 74.5, stock: 30, image: img('keyboard'), description: 'Compact 75% layout with hot-swappable switches and RGB backlight.' },
  { name: 'Portable Speaker', category: 'Electronics', price: 39.99, stock: 40, image: img('speaker'), description: 'Water-resistant speaker with deep bass and 12 hours of playtime.' },
  { name: 'Cotton T-Shirt', category: 'Clothing', price: 15.0, stock: 100, image: img('tshirt'), description: 'Soft 100% organic cotton crew-neck tee, available in classic colours.' },
  { name: 'Denim Jacket', category: 'Clothing', price: 59.99, stock: 20, image: img('jacket'), description: 'Timeless denim jacket with a relaxed fit and button closure.' },
  { name: 'Running Shoes', category: 'Clothing', price: 84.0, stock: 35, image: img('shoes'), description: 'Lightweight, breathable running shoes with responsive cushioning.' },
  { name: 'Ceramic Coffee Mug', category: 'Home', price: 12.5, stock: 60, image: img('mug'), description: 'Handmade 350ml ceramic mug, dishwasher and microwave safe.' },
  { name: 'Desk Lamp', category: 'Home', price: 32.0, stock: 18, image: img('lamp'), description: 'Adjustable LED desk lamp with three colour temperatures.' },
  { name: 'Throw Blanket', category: 'Home', price: 28.75, stock: 22, image: img('blanket'), description: 'Cosy knitted throw blanket, perfect for the sofa.' },
  { name: 'The Pragmatic Programmer', category: 'Books', price: 42.0, stock: 12, image: img('book1'), description: 'A classic guide to software craftsmanship, 20th anniversary edition.' },
  { name: 'Clean Code', category: 'Books', price: 37.5, stock: 0, image: img('book2'), description: 'A handbook of agile software craftsmanship. (Currently out of stock.)' },
];

async function seed() {
  await connectDB();

  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`Inserted ${products.length} products`);

  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  let admin = await User.findOne({ email });
  if (!admin) admin = new User({ name: 'Admin', email });
  admin.password = password;
  admin.isAdmin = true;
  await admin.save();
  console.log(`Admin user ready: ${email}`);

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
