import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { config } from '../src/config/config.js';

const [emailArgument, confirmationArgument] = process.argv.slice(2);
const email = emailArgument?.trim();

if (!email || confirmationArgument !== `--confirm-email=${email}`) {
  console.error('Uso: npm run admin:grant -- <email> --confirm-email=<mismo-email>');
  process.exitCode = 1;
} else if (!config.mongoUri?.trim()) {
  console.error('Falta MONGO_URI en backend/.env.');
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(config.mongoUri);
    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: 'admin' } },
      { new: true, runValidators: true }
    );

    if (!user) {
      console.error(`No existe una cuenta con el email ${email}. Regístrala antes de promoverla.`);
      process.exitCode = 1;
    } else {
      console.log(`Rol administrador asignado a ${user.email}.`);
    }
  } catch {
    console.error('No se pudo asignar el rol administrador. Verifica MongoDB y MONGO_URI.');
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
