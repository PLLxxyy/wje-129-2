import { Router, Response } from 'express';
import db from '../db.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';

const router = Router();

// POST /api/chat/start - start a chat about an item (buyer clicks "我想要")
router.post('/start', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const { itemId } = req.body;

    if (!itemId) {
      res.status(400).json({ error: '物品ID不能为空' });
      return;
    }

    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(itemId) as Record<string, unknown> | undefined;
    if (!item) {
      res.status(404).json({ error: '物品不存在' });
      return;
    }

    if (item.user_id === req.userId) {
      res.status(400).json({ error: '不能和自己聊天' });
      return;
    }

    if (item.status !== 'active') {
      res.status(400).json({ error: '该物品已下架或已售出' });
      return;
    }

    // Check if chat already exists
    const existingChat = db.prepare(
      'SELECT * FROM chats WHERE item_id = ? AND buyer_id = ?'
    ).get(itemId, req.userId!) as Record<string, unknown> | undefined;

    if (existingChat) {
      res.json({ chat: existingChat });
      return;
    }

    const result = db.prepare(
      'INSERT INTO chats (item_id, buyer_id, seller_id) VALUES (?, ?, ?)'
    ).run(itemId, req.userId!, item.user_id as number);

    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(result.lastInsertRowid);

    res.json({ chat });
  } catch (err) {
    console.error('Start chat error:', err);
    res.status(500).json({ error: '创建聊天失败' });
  }
});

// GET /api/chat/list - get my chats
router.get('/list', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const chats = db.prepare(`
      SELECT chats.*,
        items.title as item_title,
        items.price as item_price,
        items.images as item_images,
        items.status as item_status,
        seller.nickname as seller_nickname,
        buyer.nickname as buyer_nickname,
        (SELECT content FROM messages WHERE chat_id = chats.id ORDER BY created_at DESC LIMIT 1) as last_message,
        (SELECT created_at FROM messages WHERE chat_id = chats.id ORDER BY created_at DESC LIMIT 1) as last_message_time
      FROM chats
      JOIN items ON chats.item_id = items.id
      JOIN users as seller ON chats.seller_id = seller.id
      JOIN users as buyer ON chats.buyer_id = buyer.id
      WHERE chats.buyer_id = ? OR chats.seller_id = ?
      ORDER BY last_message_time DESC NULLS LAST, chats.created_at DESC
    `).all(req.userId!, req.userId!);

    res.json({ chats });
  } catch (err) {
    console.error('Get chats error:', err);
    res.status(500).json({ error: '获取聊天列表失败' });
  }
});

// GET /api/chat/:chatId/messages - get messages in a chat
router.get('/:chatId/messages', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.chatId) as Record<string, unknown> | undefined;
    if (!chat) {
      res.status(404).json({ error: '聊天不存在' });
      return;
    }

    if (chat.buyer_id !== req.userId && chat.seller_id !== req.userId) {
      res.status(403).json({ error: '无权查看此聊天' });
      return;
    }

    const messages = db.prepare(`
      SELECT messages.*, users.nickname as sender_nickname
      FROM messages
      JOIN users ON messages.sender_id = users.id
      WHERE messages.chat_id = ?
      ORDER BY messages.created_at ASC
    `).all(req.params.chatId);

    const item = db.prepare(`
      SELECT items.*, users.nickname as seller_nickname, users.username as seller_username
      FROM items
      JOIN users ON items.user_id = users.id
      WHERE items.id = ?
    `).get(chat.item_id);

    res.json({ messages, chat, item });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: '获取消息失败' });
  }
});

// POST /api/chat/:chatId/messages - send message
router.post('/:chatId/messages', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      res.status(400).json({ error: '消息内容不能为空' });
      return;
    }

    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.chatId) as Record<string, unknown> | undefined;
    if (!chat) {
      res.status(404).json({ error: '聊天不存在' });
      return;
    }

    if (chat.buyer_id !== req.userId && chat.seller_id !== req.userId) {
      res.status(403).json({ error: '无权在此聊天中发送消息' });
      return;
    }

    const result = db.prepare(
      'INSERT INTO messages (chat_id, sender_id, content) VALUES (?, ?, ?)'
    ).run(req.params.chatId, req.userId!, content.trim());

    const message = db.prepare(`
      SELECT messages.*, users.nickname as sender_nickname
      FROM messages
      JOIN users ON messages.sender_id = users.id
      WHERE messages.id = ?
    `).get(result.lastInsertRowid);

    res.json({ message });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: '发送消息失败' });
  }
});

export default router;
