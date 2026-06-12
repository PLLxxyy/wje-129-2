import db, { initDB } from './db.js';
import bcrypt from 'bcryptjs';

function seed(): void {
  initDB();

  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingUsers.count > 0) {
    console.log('Database already seeded, skipping.');
    return;
  }

  const hash = bcrypt.hashSync('123456', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (username, password, nickname, building) VALUES (?, ?, ?, ?)'
  );

  const testUser = insertUser.run('test', hash, '测试用户', '1号楼');
  const sellerUser = insertUser.run('seller', hash, '卖家小王', '2号楼');
  const user3 = insertUser.run('alice', hash, 'Alice', '3号楼');
  const user4 = insertUser.run('bob', hash, 'Bob', '1号楼');

  const insertItem = db.prepare(
    'INSERT INTO items (user_id, title, category, description, price, images, building, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  const sampleItems = [
    {
      userId: sellerUser.lastInsertRowid,
      title: '高等数学（第七版）上下册',
      category: '教材',
      description: '用了一学期，有少量笔记标注，整体九成新。上下册打包出售，不单卖。',
      price: 25,
      images: JSON.stringify(['https://via.placeholder.com/300x200/4A90D9/fff?text=高数课本']),
      building: '2号楼',
      status: 'active'
    },
    {
      userId: sellerUser.lastInsertRowid,
      title: '小米台灯Pro',
      category: '电子产品',
      description: '去年买的，护眼台灯，三档调光，功能完好。搬宿舍带不走，低价出。',
      price: 45,
      images: JSON.stringify(['https://via.placeholder.com/300x200/50C878/fff?text=小米台灯']),
      building: '2号楼',
      status: 'active'
    },
    {
      userId: testUser.lastInsertRowid,
      title: '收纳箱两个',
      category: '日用品',
      description: '塑料收纳箱，一大一小，可以放衣服或者杂物，挺结实的。',
      price: 15,
      images: JSON.stringify(['https://via.placeholder.com/300x200/FFB347/fff?text=收纳箱']),
      building: '1号楼',
      status: 'active'
    },
    {
      userId: testUser.lastInsertRowid,
      title: '罗技G304无线鼠标',
      category: '电子产品',
      description: '用了半年，手感不错，电池款的，送一节电池。换了新鼠标所以出掉。',
      price: 89,
      images: JSON.stringify(['https://via.placeholder.com/300x200/FF6B6B/fff?text=罗技鼠标']),
      building: '1号楼',
      status: 'active'
    },
    {
      userId: user3.lastInsertRowid,
      title: '线性代数+概率论课本',
      category: '教材',
      description: '两本教材打包，考完试用不上了，保存完好没有笔记。',
      price: 18,
      images: JSON.stringify(['https://via.placeholder.com/300x200/9B59B6/fff?text=数学课本']),
      building: '3号楼',
      status: 'active'
    },
    {
      userId: user4.lastInsertRowid,
      title: '宜家小书桌',
      category: '家具',
      description: '60x40cm小桌子，放在床上用的那种，有点磨损不影响使用。',
      price: 30,
      images: JSON.stringify(['https://via.placeholder.com/300x200/1ABC9C/fff?text=小书桌']),
      building: '1号楼',
      status: 'active'
    },
    {
      userId: sellerUser.lastInsertRowid,
      title: '已经卖掉的耳机（测试已售）',
      category: '电子产品',
      description: '这是一个已售出的测试物品。',
      price: 99,
      images: JSON.stringify(['https://via.placeholder.com/300x200/95A5A6/fff?text=已售出']),
      building: '2号楼',
      status: 'sold'
    }
  ];

  for (const item of sampleItems) {
    insertItem.run(
      item.userId,
      item.title,
      item.category,
      item.description,
      item.price,
      item.images,
      item.building,
      item.status
    );
  }

  console.log('Seed data inserted successfully!');
  console.log('Test accounts: test/123456, seller/123456, alice/123456, bob/123456');
}

seed();
