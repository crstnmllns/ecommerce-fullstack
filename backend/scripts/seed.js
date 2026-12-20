import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../src/config/config.ts';
import Product from '../src/models/Product.js';
import User from '../src/models/User.js';
import Order from '../src/models/Order.js';

const products = [
  { name: 'Zapatillas Nike Air Max 90', category: 'Zapatillas', price: 89990, stock: 12, imageURL: '/images/zapatillas.svg' },
  { name: 'Zapatillas Adidas Ultraboost 22', category: 'Zapatillas', price: 109990, stock: 8, imageURL: '/images/zapatillas.svg' },
  { name: 'Zapatillas New Balance 574', category: 'Zapatillas', price: 74990, stock: 15, imageURL: '/images/zapatillas.svg' },
  { name: 'TV Samsung Crystal UHD 55"', category: 'Televisores', price: 429990, stock: 6, imageURL: '/images/televisor.svg' },
  { name: 'TV LG OLED evo 65"', category: 'Televisores', price: 899990, stock: 4, imageURL: '/images/televisor.svg' },
  { name: 'TV Sony Bravia 43"', category: 'Televisores', price: 329990, stock: 9, imageURL: '/images/televisor.svg' },
  { name: 'Parlante JBL Flip 6', category: 'Parlantes', price: 89990, stock: 20, imageURL: '/images/parlante.svg' },
  { name: 'Parlante Sonos Era 100', category: 'Parlantes', price: 249990, stock: 7, imageURL: '/images/parlante.svg' },
  { name: 'Parlante Marshall Emberton II', category: 'Parlantes', price: 139990, stock: 11, imageURL: '/images/parlante.svg' }
];

const customers = [
  { name: 'Camila González', email: 'camila.gonzalez@demo.cl', daysAgo: 200 },
  { name: 'Mateo Ramírez', email: 'mateo.ramirez@demo.cl', daysAgo: 120 },
  { name: 'Fernanda Soto', email: 'fernanda.soto@demo.cl', daysAgo: 45 },
  { name: 'Juan Pérez', email: 'juan.perez@demo.cl', daysAgo: 10 }
];

const admin = { name: 'Administrador Demo', email: 'admin@demo.cl', daysAgo: 240 };

const orderTemplates = [
  { customer: 0, items: [[0, 1], [6, 1]], daysAgo: 170, refundRatio: 0 },
  { customer: 1, items: [[3, 1]], daysAgo: 150, refundRatio: 0 },
  { customer: 2, items: [[1, 1]], daysAgo: 132, refundRatio: 0.3 },
  { customer: null, items: [[7, 1]], daysAgo: 110, refundRatio: 0 },
  { customer: 3, items: [[0, 2]], daysAgo: 92, refundRatio: 0 },
  { customer: 1, items: [[4, 1], [8, 1]], daysAgo: 75, refundRatio: 1 },
  { customer: 2, items: [[5, 1]], daysAgo: 60, refundRatio: 0 },
  { customer: 0, items: [[6, 2]], daysAgo: 45, refundRatio: 0.5 },
  { customer: null, items: [[2, 1]], daysAgo: 30, refundRatio: 0 },
  { customer: 3, items: [[3, 1]], daysAgo: 18, refundRatio: 0 },
  { customer: 1, items: [[8, 1]], daysAgo: 9, refundRatio: 0 },
  { customer: 2, items: [[1, 1], [7, 1]], daysAgo: 3, refundRatio: 0 }
];

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const clearDemoData = async () => {
  const [productsResult, usersResult, ordersResult] = await Promise.all([
    Product.deleteMany({ source: 'seed' }),
    User.deleteMany({ source: 'seed' }),
    Order.deleteMany({ source: 'seed' })
  ]);
  console.log(`Datos demo eliminados: ${productsResult.deletedCount} productos, ${usersResult.deletedCount} usuarios y ${ordersResult.deletedCount} órdenes.`);
};

const seedDemoData = async () => {
  let seededProducts = await Product.find({ source: 'seed' }).lean();
  if (seededProducts.length === 0) {
    const now = new Date();
    await Product.collection.insertMany(products.map((product) => ({
      ...product,
      description: `Producto de demostración: ${product.name}.`,
      source: 'seed',
      createdAt: now,
      updatedAt: now
    })));
    seededProducts = await Product.find({ source: 'seed' }).lean();
    console.log(`Productos demo creados: ${seededProducts.length}.`);
  }

  let seededUsers = await User.find({ source: 'seed' }).lean();
  if (seededUsers.length === 0) {
    const customerPassword = await bcrypt.hash('Demo123!', 10);
    const adminPassword = await bcrypt.hash('Admin123!', 10);
    const now = new Date();
    await User.collection.insertMany([
      { ...admin, password: adminPassword, role: 'admin', source: 'seed', createdAt: daysAgo(admin.daysAgo), updatedAt: now },
      ...customers.map((customer) => ({
        name: customer.name,
        email: customer.email,
        password: customerPassword,
        role: 'user',
        source: 'seed',
        createdAt: daysAgo(customer.daysAgo),
        updatedAt: now
      }))
    ]);
    seededUsers = await User.find({ source: 'seed' }).lean();
    console.log(`Usuarios demo creados: ${seededUsers.length}.`);
  }

  const seededOrders = await Order.countDocuments({ source: 'seed' });
  if (seededOrders === 0) {
    const userByEmail = new Map(seededUsers.map((user) => [user.email, user]));
    const productByName = new Map(seededProducts.map((product) => [product.name, product]));
    const docs = orderTemplates.map((template, index) => {
      const createdAt = daysAgo(template.daysAgo);
      const items = template.items.map(([productIndex, quantity]) => {
        const product = productByName.get(products[productIndex].name);
        return {
          productId: product._id,
          name: product.name,
          category: product.category,
          unitPrice: product.price,
          quantity,
          subtotal: product.price * quantity
        };
      });
      const totalAmount = items.reduce((total, item) => total + item.subtotal, 0);
      const refundedAmount = Math.round(totalAmount * template.refundRatio);
      const refundStatus = refundedAmount <= 0 ? 'none' : refundedAmount >= totalAmount ? 'refunded' : 'partial';
      const paymentStatus = refundStatus === 'refunded'
        ? 'refunded'
        : refundStatus === 'partial'
          ? 'partially_refunded'
          : 'succeeded';
      const sequence = String(index + 1).padStart(3, '0');
      const customer = template.customer === null
        ? null
        : userByEmail.get(customers[template.customer].email);

      return {
        _id: new mongoose.Types.ObjectId(),
        userId: customer?._id || null,
        stripeSessionId: `cs_seed_demo_${sequence}`,
        stripePaymentIntentId: `pi_seed_demo_${sequence}`,
        items,
        totalAmount,
        refundedAmount,
        netAmount: totalAmount - refundedAmount,
        currency: 'CLP',
        status: 'paid',
        inventoryStatus: 'committed',
        paymentStatus,
        refundStatus,
        source: 'seed',
        lastStripeEventAt: createdAt,
        createdAt,
        updatedAt: createdAt
      };
    });

    await Order.collection.insertMany(docs);
    console.log(`Órdenes demo creadas: ${docs.length}.`);
  } else {
    console.log(`Ya existen ${seededOrders} órdenes demo; no se duplicaron.`);
  }

  console.log('Acceso admin demo: admin@demo.cl / Admin123!');
};

if (!config.mongoUri?.trim()) {
  console.error('Falta MONGO_URI en el entorno.');
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(config.mongoUri);
    if (process.argv.includes('--clear')) {
      await clearDemoData();
    } else {
      await seedDemoData();
    }
  } catch (error) {
    console.error(`No se pudo completar la operación: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
