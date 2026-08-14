import mongoose from 'mongoose';

const connectDB = async (): Promise<void> => {
  try {
    let mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      if (process.env.NODE_ENV === 'production') {
        console.error('MONGODB_URI is not set in production. Exiting.');
        process.exit(1);
      }

      mongoUri = 'mongodb://localhost:27017/smart-task-management';
      console.warn('MONGODB_URI not set. Falling back to localhost for development.');
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error}`);
    process.exit(1);
  }
};

export default connectDB;
