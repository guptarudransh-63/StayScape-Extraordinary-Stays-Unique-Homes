import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { getIO } from '../sockets/index.js';

export async function getConversations(req, res, next) {
  try {
    const userId = req.user._id;
    const conversations = await Conversation.find({
      participants: userId,
    })
      .populate('participants', 'firstName lastName avatarUrl email isHost')
      .populate('listingId', 'title photos address')
      .populate('bookingId', 'code checkIn checkOut status')
      .sort({ lastMessageAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { conversations },
    });
  } catch (err) {
    next(err);
  }
}

export async function createOrGetConversation(req, res, next) {
  try {
    const userId = req.user._id;
    const { recipientId, listingId, bookingId } = req.body;

    if (recipientId === userId.toString()) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_RECIPIENT', message: 'You cannot message yourself.' },
      });
    }

    // Find existing conversation with same participants and listing
    let conversation = await Conversation.findOne({
      participants: { $all: [userId, recipientId] },
      ...(listingId ? { listingId } : {}),
    });

    if (!conversation) {
      conversation = new Conversation({
        participants: [userId, recipientId],
        listingId: listingId || null,
        bookingId: bookingId || null,
      });
      await conversation.save();
    }

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'firstName lastName avatarUrl email isHost')
      .populate('listingId', 'title photos address')
      .populate('bookingId', 'code checkIn checkOut status')
      .lean();

    return res.status(200).json({
      success: true,
      data: { conversation: populated },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMessages(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Conversation not found.' },
      });
    }

    const isParticipant = conversation.participants.some((p) => p.toString() === userId.toString());
    if (!isParticipant && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized access to conversation.' },
      });
    }

    const messages = await Message.find({ conversationId: id })
      .populate('senderId', 'firstName lastName avatarUrl')
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { messages },
    });
  } catch (err) {
    next(err);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const { id } = req.params;
    const { text } = req.body;
    const senderId = req.user._id;

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Conversation not found.' },
      });
    }

    const isParticipant = conversation.participants.some((p) => p.toString() === senderId.toString());
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized to send message in this conversation.' },
      });
    }

    const receiverId = conversation.participants.find((p) => p.toString() !== senderId.toString());

    const message = new Message({
      conversationId: id,
      senderId,
      receiverId,
      text,
    });

    await message.save();

    conversation.lastMessageText = text;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populated = await Message.findById(message._id)
      .populate('senderId', 'firstName lastName avatarUrl')
      .lean();

    // Emit live Socket.IO update if active
    try {
      const io = getIO();
      if (io) {
        io.to(`conversation_${id}`).emit('new_message', populated);
        io.to(`user_${receiverId}`).emit('message_notification', {
          conversationId: id,
          senderName: req.user.fullName,
          text,
        });
      }
    } catch (e) {
      // Socket emission non-critical
    }

    return res.status(201).json({
      success: true,
      data: { message: populated },
    });
  } catch (err) {
    next(err);
  }
}
