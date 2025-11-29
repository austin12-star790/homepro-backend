const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const providerRoutes = require('./src/routes/provider-routes');
const customerRoutes = require('./src/routes/customer-routes');
const chatRoutes = require('./src/chat/chat-routes');
const socketUtil = require('./utils/socket');
const bodyParser = require('body-parser');
const path = require('path');

dotenv.config();

const app = express();
const server = http.createServer(app);

// initSocket may be exported either directly or as a property
const initSocket = socketUtil && (socketUtil.initSocket || socketUtil.default || socketUtil);
if (typeof initSocket === 'function') initSocket(server);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(path.resolve(), 'uploads')));

// Routes
app.use('/api/providers', providerRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/chat', chatRoutes);

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
