import express from 'express';
import mongoDB from './src/config/db/mongo-db.js';

import authRouter from './src/feature_auth/controllers/auth-controller.js';
import friendRouter from './src/feature_friend/controllers/friend-controller.js';
import groupRouter from './src/feature_group/controllers/group-controller.js';

import {protect} from './src/feature_auth/services/auth-service.js';

const app = express();
app.use(express.json());

app.use("/api/auth", authRouter);

mongoDB();

app.use(protect);

app.use("/api/friend", friendRouter);
app.use("/api/group", groupRouter);

app.get('/healthCheck', (req, res) => {
    return res.send('Okkay');
});

app.listen(3000, () => {
console.log('server running on http://localhost:3000');
});