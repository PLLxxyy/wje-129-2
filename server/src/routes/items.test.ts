import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index.js';
import db from '../db.js';
import { generateToken } from '../middleware/auth.js';

describe('Items - 编辑后更新时间验证', () => {
  let userId: number;
  let token: string;
  let otherUserId: number;
  let otherToken: string;

  beforeAll(() => {
    db.exec(`
      DELETE FROM messages;
      DELETE FROM chats;
      DELETE FROM items;
      DELETE FROM users;
    `);
  });

  beforeEach(() => {
    db.exec(`
      DELETE FROM messages;
      DELETE FROM chats;
      DELETE FROM items;
      DELETE FROM users;
    `);

    const hash = bcrypt.hashSync('123456', 10);
    const userResult = db
      .prepare('INSERT INTO users (username, password, nickname, building) VALUES (?, ?, ?, ?)')
      .run('tester', hash, '测试员', '1号楼');
    userId = Number(userResult.lastInsertRowid);
    token = generateToken(userId, 'tester');

    const otherResult = db
      .prepare('INSERT INTO users (username, password, nickname, building) VALUES (?, ?, ?, ?)')
      .run('other', hash, '其他用户', '2号楼');
    otherUserId = Number(otherResult.lastInsertRowid);
    otherToken = generateToken(otherUserId, 'other');
  });

  describe('PUT /api/items/:id - 编辑物品', () => {
    it('编辑自己的物品后 updated_at 应该被更新', async () => {
      const createResult = db
        .prepare(
          `INSERT INTO items (user_id, title, category, description, price, images, building, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', DATETIME('now', '-2 hours'), DATETIME('now', '-2 hours'))`
        )
        .run(userId, '旧标题', '教材', '旧描述', 10, JSON.stringify([]), '1号楼');
      const itemId = Number(createResult.lastInsertRowid);

      const before = db.prepare('SELECT updated_at FROM items WHERE id = ?').get(itemId) as { updated_at: string };

      await new Promise(resolve => setTimeout(resolve, 1100));

      const res = await request(app)
        .put(`/api/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: '新标题', price: 20 });

      expect(res.status).toBe(200);
      expect(res.body.item.title).toBe('新标题');
      expect(res.body.item.price).toBe(20);

      const after = db.prepare('SELECT updated_at FROM items WHERE id = ?').get(itemId) as { updated_at: string };
      expect(new Date(after.updated_at + 'Z').getTime()).toBeGreaterThan(
        new Date(before.updated_at + 'Z').getTime()
      );
    });

    it('返回的物品数据中包含 updated_at 字段', async () => {
      const createResult = db
        .prepare(
          `INSERT INTO items (user_id, title, category, description, price, images, building, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`
        )
        .run(userId, '测试物品', '日用品', '测试描述', 15, JSON.stringify([]), '1号楼');
      const itemId = Number(createResult.lastInsertRowid);

      const res = await request(app)
        .put(`/api/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ description: '更新后的描述' });

      expect(res.status).toBe(200);
      expect(res.body.item).toHaveProperty('updated_at');
      expect(typeof res.body.item.updated_at).toBe('string');
      expect(res.body.item.updated_at.length).toBeGreaterThan(0);
    });

    it('不能编辑别人发布的物品', async () => {
      const createResult = db
        .prepare(
          `INSERT INTO items (user_id, title, category, description, price, images, building, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`
        )
        .run(otherUserId, '别人的物品', '日用品', '描述', 10, JSON.stringify([]), '2号楼');
      const itemId = Number(createResult.lastInsertRowid);

      const res = await request(app)
        .put(`/api/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: '我想改' });

      expect(res.status).toBe(403);
    });

    it('已售出的物品不能编辑', async () => {
      const createResult = db
        .prepare(
          `INSERT INTO items (user_id, title, category, description, price, images, building, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'sold')`
        )
        .run(userId, '已售出物品', '日用品', '描述', 10, JSON.stringify([]), '1号楼');
      const itemId = Number(createResult.lastInsertRowid);

      const res = await request(app)
        .put(`/api/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: '我想改' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/items - 首页列表', () => {
    it('列表返回 updated_at 字段', async () => {
      db.prepare(
        `INSERT INTO items (user_id, title, category, description, price, images, building, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`
      ).run(userId, '物品A', '日用品', '描述', 10, JSON.stringify([]), '1号楼');

      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body.items[0]).toHaveProperty('updated_at');
    });

    it('编辑过的物品按 updated_at 排序排到最前面', async () => {
      const oldResult = db
        .prepare(
          `INSERT INTO items (user_id, title, category, description, price, images, building, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', DATETIME('now', '-10 hours'), DATETIME('now', '-10 hours'))`
        )
        .run(userId, '旧物品', '日用品', '描述1', 10, JSON.stringify([]), '1号楼');
      const oldItemId = Number(oldResult.lastInsertRowid);

      const newResult = db
        .prepare(
          `INSERT INTO items (user_id, title, category, description, price, images, building, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', DATETIME('now', '-5 hours'), DATETIME('now', '-5 hours'))`
        )
        .run(otherUserId, '新物品', '教材', '描述2', 20, JSON.stringify([]), '2号楼');
      const newItemId = Number(newResult.lastInsertRowid);

      await new Promise(resolve => setTimeout(resolve, 1100));

      await request(app)
        .put(`/api/items/${oldItemId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ price: 99 });

      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      const ids = res.body.items.map((i: { id: number }) => i.id);
      expect(ids.indexOf(oldItemId)).toBeLessThan(ids.indexOf(newItemId));
    });
  });

  describe('GET /api/items/user/mine - 我的发布列表', () => {
    it('我的发布列表返回 updated_at 字段', async () => {
      db.prepare(
        `INSERT INTO items (user_id, title, category, description, price, images, building, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`
      ).run(userId, '我的物品', '日用品', '描述', 10, JSON.stringify([]), '1号楼');

      const res = await request(app)
        .get('/api/items/user/mine')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body.items[0]).toHaveProperty('updated_at');
    });

    it('我的发布列表按 updated_at 倒序排列，编辑过的在最前', async () => {
      const aResult = db
        .prepare(
          `INSERT INTO items (user_id, title, category, description, price, images, building, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', DATETIME('now', '-10 hours'), DATETIME('now', '-10 hours'))`
        )
        .run(userId, '物品A', '日用品', '描述1', 10, JSON.stringify([]), '1号楼');
      const itemAId = Number(aResult.lastInsertRowid);

      db.prepare(
        `INSERT INTO items (user_id, title, category, description, price, images, building, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', DATETIME('now', '-2 hours'), DATETIME('now', '-2 hours'))`
      ).run(userId, '物品B', '教材', '描述2', 20, JSON.stringify([]), '1号楼');

      await new Promise(resolve => setTimeout(resolve, 1100));

      await request(app)
        .put(`/api/items/${itemAId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ price: 15 });

      const res = await request(app)
        .get('/api/items/user/mine')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.items[0].id).toBe(itemAId);
    });
  });
});
