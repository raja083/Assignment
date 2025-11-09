import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { createQueue, listQueues, deleteQueue } from '../controllers/queue.controller.js';


const r = Router();


r.post('/', auth, createQueue);
r.get('/', auth, listQueues);
r.delete('/:id', auth, deleteQueue);


export default r;