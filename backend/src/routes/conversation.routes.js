import express from 'express';
import { z } from 'zod';
import {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
} from '../controllers/conversation.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const createConvSchema = {
  body: z.object({
    recipientId: z.string().min(1),
    listingId: z.string().optional().nullable(),
    bookingId: z.string().optional().nullable(),
  }),
};

const messageSchema = {
  body: z.object({
    text: z.string().min(1).max(3000),
  }),
};

router.get('/', requireAuth, getConversations);
router.post('/', requireAuth, validate(createConvSchema), createOrGetConversation);
router.get('/:id/messages', requireAuth, getMessages);
router.post('/:id/messages', requireAuth, validate(messageSchema), sendMessage);

export default router;
