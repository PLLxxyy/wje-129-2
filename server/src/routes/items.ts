import { Router, Response } from 'express';
import db from '../db.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';

const router = Router();

// GET /api/items - list items with filters
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const { category, building, minPrice, maxPrice, search, page = '1', pageSize = '20' } = req.query;

    let sql = `
      SELECT items.*, users.nickname as seller_nickname, users.building as seller_building
      FROM items
      JOIN users ON items.user_id = users.id
      WHERE items.status = 'active'
    `;
    const params: (string | number)[] = [];

    if (category && category !== '全部') {
      sql += ' AND items.category = ?';
      params.push(category as string);
    }

    if (building && building !== '全部') {
      sql += ' AND items.building = ?';
      params.push(building as string);
    }

    if (minPrice) {
      sql += ' AND items.price >= ?';
      params.push(Number(minPrice));
    }

    if (maxPrice) {
      sql += ' AND items.price <= ?';
      params.push(Number(maxPrice));
    }

    if (search) {
      sql += ' AND (items.title LIKE ? OR items.description LIKE ?)';
      const keyword = `%${search}%`;
      params.push(keyword, keyword);
    }

    const countSql = sql.replace(
      /SELECT items\.\*, users\.nickname as seller_nickname, users\.building as seller_building/,
      'SELECT COUNT(*) as total'
    );
    const countResult = db.prepare(countSql).get(...params) as { total: number };

    sql += ' ORDER BY items.updated_at DESC';
    const pageNum = Math.max(1, Number(page));
    const size = Math.min(50, Math.max(1, Number(pageSize)));
    sql += ' LIMIT ? OFFSET ?';
    params.push(size, (pageNum - 1) * size);

    const items = db.prepare(sql).all(...params);

    res.json({
      items,
      total: countResult.total,
      page: pageNum,
      pageSize: size
    });
  } catch (err) {
    console.error('Get items error:', err);
    res.status(500).json({ error: '获取物品列表失败' });
  }
});

// IMPORTANT: These routes MUST be before /:id to avoid conflicts
// GET /api/items/user/mine - my posted items
router.get('/user/mine', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const items = db.prepare(`
      SELECT items.*, users.nickname as seller_nickname
      FROM items
      JOIN users ON items.user_id = users.id
      WHERE items.user_id = ?
      ORDER BY items.updated_at DESC
    `).all(req.userId!);

    res.json({ items });
  } catch (err) {
    console.error('Get my items error:', err);
    res.status(500).json({ error: '获取我的发布失败' });
  }
});

// GET /api/items/user/bought - items I bought
router.get('/user/bought', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const items = db.prepare(`
      SELECT items.*, users.nickname as seller_nickname
      FROM items
      JOIN users ON items.user_id = users.id
      WHERE items.sold_to = ?
      ORDER BY items.updated_at DESC
    `).all(req.userId!);

    res.json({ items });
  } catch (err) {
    console.error('Get bought items error:', err);
    res.status(500).json({ error: '获取已购物品失败' });
  }
});

// GET /api/items/:id - item detail
router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const item = db.prepare(`
      SELECT items.*, users.nickname as seller_nickname, users.building as seller_building, users.username as seller_username
      FROM items
      JOIN users ON items.user_id = users.id
      WHERE items.id = ?
    `).get(req.params.id) as Record<string, unknown> | undefined;

    if (!item) {
      res.status(404).json({ error: '物品不存在' });
      return;
    }

    res.json({ item });
  } catch (err) {
    console.error('Get item detail error:', err);
    res.status(500).json({ error: '获取物品详情失败' });
  }
});

// POST /api/items - create item
router.post('/', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const { title, category, description, price, images, building } = req.body;

    if (!title || !category || !description || price === undefined) {
      res.status(400).json({ error: '标题、分类、描述和价格不能为空' });
      return;
    }

    if (Number(price) < 0) {
      res.status(400).json({ error: '价格不能为负数' });
      return;
    }

    let itemBuilding = building;
    if (!itemBuilding) {
      const user = db.prepare('SELECT building FROM users WHERE id = ?').get(req.userId!) as { building: string } | undefined;
      itemBuilding = user?.building || '';
    }

    const imagesStr = JSON.stringify(images || []);

    const result = db.prepare(
      'INSERT INTO items (user_id, title, category, description, price, images, building) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(req.userId!, title, category, description, Number(price), imagesStr, itemBuilding);

    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(result.lastInsertRowid);

    res.json({ message: '发布成功', item });
  } catch (err) {
    console.error('Create item error:', err);
    res.status(500).json({ error: '发布失败，请稍后重试' });
  }
});

// PUT /api/items/:id - update item
router.put('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const { title, category, description, price, images, building } = req.body;
    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;

    if (!item) {
      res.status(404).json({ error: '物品不存在' });
      return;
    }

    if (item.user_id !== req.userId) {
      res.status(403).json({ error: '只能编辑自己发布的物品' });
      return;
    }

    if (item.status === 'sold') {
      res.status(400).json({ error: '已售出的物品不能编辑' });
      return;
    }

    const newTitle = title !== undefined ? title : item.title;
    const newCategory = category !== undefined ? category : item.category;
    const newDescription = description !== undefined ? description : item.description;
    const newPrice = price !== undefined ? Number(price) : item.price;
    const newBuilding = building !== undefined ? building : item.building;
    const newImages = images !== undefined ? JSON.stringify(images) : item.images;

    if (!newTitle || !newCategory || !newDescription || newPrice === undefined) {
      res.status(400).json({ error: '标题、分类、描述和价格不能为空' });
      return;
    }

    if (Number(newPrice) < 0) {
      res.status(400).json({ error: '价格不能为负数' });
      return;
    }

    db.prepare(
      `UPDATE items SET title = ?, category = ?, description = ?, price = ?, images = ?, building = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(newTitle, newCategory, newDescription, Number(newPrice), newImages, newBuilding, req.params.id);

    const updatedItem = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id);

    res.json({ message: '编辑成功', item: updatedItem });
  } catch (err) {
    console.error('Update item error:', err);
    res.status(500).json({ error: '编辑失败，请稍后重试' });
  }
});

// PUT /api/items/:id/status - toggle status
router.put('/:id/status', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;

    if (!item) {
      res.status(404).json({ error: '物品不存在' });
      return;
    }

    if (item.user_id !== req.userId) {
      res.status(403).json({ error: '只能操作自己发布的物品' });
      return;
    }

    const newStatus = status === 'active' ? 'active' : 'inactive';
    db.prepare('UPDATE items SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newStatus, req.params.id);

    res.json({ message: newStatus === 'active' ? '已上架' : '已下架', status: newStatus });
  } catch (err) {
    console.error('Update item status error:', err);
    res.status(500).json({ error: '操作失败' });
  }
});

// PUT /api/items/:id/sold - mark as sold
router.put('/:id/sold', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const { buyerId } = req.body;
    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;

    if (!item) {
      res.status(404).json({ error: '物品不存在' });
      return;
    }

    if (item.user_id !== req.userId) {
      res.status(403).json({ error: '只有卖家可以标记已售出' });
      return;
    }

    db.prepare('UPDATE items SET status = ?, sold_to = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run('sold', buyerId || null, req.params.id);

    res.json({ message: '已标记为售出' });
  } catch (err) {
    console.error('Mark sold error:', err);
    res.status(500).json({ error: '操作失败' });
  }
});

export default router;
