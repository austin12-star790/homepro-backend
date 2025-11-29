const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Provider = require('./models/provider');
const Service = require('./models/service');

dotenv.config();

const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // Clear existing
        await User.deleteMany();
        await Provider.deleteMany();
        await Service.deleteMany();
        console.log('Cleared existing data');

        // Users
        const customer = await User.create({
            name: 'John Doe',
            email: 'john@example.com',
            password: 'password',
            role: 'user',
            phone: '+1111111111'
        });
        console.log('Customer created:', customer._id);

        const providerUser = await User.create({
            name: 'Jane Smith',
            email: 'jane@example.com',
            password: 'password',
            role: 'provider',
            phone: '+2222222222'
        });
        console.log('Provider user created:', providerUser._id);

        // Provider
        const provider = await Provider.create({
            user: providerUser._id,
            categories: ['plumbing'],
            experienceYears: 5,
            hourlyRate: 30,
            serviceAreas: ['New York']
        });
        console.log('Provider created:', provider._id);

        // Services
        const service = await Service.create({
            name: 'Fix Leaking Pipe',
            category: 'plumbing',
            basePrice: 50
        });
        console.log('Service created:', service._id);

        console.log('✅ Seed data created successfully');
        process.exit(0);
    } catch (err) {
        console.error('❌ Seed error:', err);
        process.exit(1);
    }
};

seed();
