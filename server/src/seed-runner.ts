import db from './db.js';
import bcrypt from 'bcryptjs';

export function runSeedIfEmpty(): void {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingUsers.count > 0) {
    return;
  }

  console.log('Empty database detected, seeding data...');
  const hash = bcrypt.hashSync('123456', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (username, password, nickname, building) VALUES (?, ?, ?, ?)'
  );

  const testUser = insertUser.run('test', hash, '测试用户', '1号楼');
  const sellerUser = insertUser.run('seller', hash, '卖家小王', '2号楼');
  insertUser.run('alice', hash, 'Alice', '3号楼');
  insertUser.run('bob', hash, 'Bob', '1号楼');

  const insertItem = db.prepare(
    'INSERT INTO items (user_id, title, category, description, price, images, building, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  insertItem.run(
    Number(sellerUser.lastInsertRowid),
    '高等数学（第七版）上下册',
    '教材',
    '用了一学期，有少量笔记标注，整体九成新。上下册打包出售，不单卖。',
    25,
    JSON.stringify(['https://via.placeholder.com/300x200/4A90D9/fff?text=高数课本']),
    '2号楼',
    'active'
  );

  insertItem.run(
    Number(sellerUser.lastInsertRowid),
    '小米台灯Pro',
    '电子产品',
    '去年买的，护眼台灯，三档调光，功能完好。搬宿舍带不走，低价出。',
    45,
    JSON.stringify(['https://via.placeholder.com/300x200/50C878/fff?text=小米台灯']),
    '2号楼',
    'active'
  );

  insertItem.run(
    Number(testUser.lastInsertRowid),
    '收纳箱两个',
    '日用品',
    '塑料收纳箱，一大一小，可以放衣服或者杂物，挺结实的。',
    15,
    JSON.stringify(['https://via.placeholder.com/300x200/FFB347/fff?text=收纳箱']),
    '1号楼',
    'active'
  );

  insertItem.run(
    Number(testUser.lastInsertRowid),
    '罗技G304无线鼠标',
    '电子产品',
    '用了半年，手感不错，电池款的，送一节电池。换了新鼠标所以出掉。',
    89,
    JSON.stringify(['https://via.placeholder.com/300x200/FF6B6B/fff?text=罗技鼠标']),
    '1号楼',
    'active'
  );

  insertItem.run(
    3,
    '线性代数+概率论课本',
    '教材',
    '两本教材打包，考完试用不上了，保存完好没有笔记。',
    18,
    JSON.stringify(['https://via.placeholder.com/300x200/9B59B6/fff?text=数学课本']),
    '3号楼',
    'active'
  );

  insertItem.run(
    4,
    '宜家小书桌',
    '家具',
    '60x40cm小桌子，放在床上用的那种，有点磨损不影响使用。',
    30,
    JSON.stringify(['https://via.placeholder.com/300x200/1ABC9C/fff?text=小书桌']),
    '1号楼',
    'active'
  );

  insertItem.run(
    Number(sellerUser.lastInsertRowid),
    '已售出的耳机（测试）',
    '电子产品',
    '这是一个已售出的测试物品。',
    99,
    JSON.stringify(['https://via.placeholder.com/300x200/95A5A6/fff?text=已售出']),
    '2号楼',
    'sold'
  );

  console.log('Seed data inserted: 4 users, 7 items');
  console.log('Test accounts: test/123456, seller/123456, alice/123456, bob/123456');
}
