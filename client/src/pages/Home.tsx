import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getItems, Item, User } from '../api';

const CATEGORIES = ['全部', '教材', '电子产品', '日用品', '家具', '衣物', '其他'];
const BUILDINGS = ['全部', '1号楼', '2号楼', '3号楼', '4号楼', '5号楼', '6号楼', '7号楼', '8号楼'];

function parseImages(imagesStr: string): string[] {
  try {
    return JSON.parse(imagesStr);
  } catch {
    return [];
  }
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'Z');
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '更新于 刚刚';
  if (mins < 60) return `更新于 ${mins}分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `更新于 ${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `更新于 ${days}天前`;
  return `更新于 ${d.toLocaleDateString('zh-CN')}`;
}

interface Props {
  user: User | null;
}

export default function Home({ user }: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('全部');
  const [building, setBuilding] = useState('全部');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [total, setTotal] = useState(0);
  const navigate = useNavigate();

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getItems({
        category: category !== '全部' ? category : undefined,
        building: building !== '全部' ? building : undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        search: search || undefined,
      });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      console.error('Failed to fetch items:', err);
    } finally {
      setLoading(false);
    }
  }, [category, building, minPrice, maxPrice, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handlePriceFilter = () => {
    fetchItems();
  };

  // Default building filter to user's building
  useEffect(() => {
    if (user?.building && building === '全部') {
      // Don't auto-filter, let user choose
    }
  }, [user, building]);

  return (
    <div className="container">
      <div className="filter-bar">
        <form onSubmit={handleSearch} style={{ display: 'flex', flex: 1, gap: 8, minWidth: 200 }}>
          <input
            className="search-input"
            type="text"
            placeholder="搜索物品..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
          <button className="btn btn-primary btn-sm" type="submit">搜索</button>
        </form>
        <select value={category} onChange={e => setCategory(e.target.value)}>
          {CATEGORIES.map(c => <option key={c} value={c}>{c === '全部' ? '全部分类' : c}</option>)}
        </select>
        <select value={building} onChange={e => setBuilding(e.target.value)}>
          {BUILDINGS.map(b => <option key={b} value={b}>{b === '全部' ? '全部楼栋' : b}</option>)}
        </select>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            type="number"
            placeholder="最低价"
            value={minPrice}
            onChange={e => setMinPrice(e.target.value)}
            style={{ width: 80, padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13 }}
          />
          <span style={{ color: '#999' }}>-</span>
          <input
            type="number"
            placeholder="最高价"
            value={maxPrice}
            onChange={e => setMaxPrice(e.target.value)}
            style={{ width: 80, padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13 }}
          />
          <button className="btn btn-outline btn-sm" onClick={handlePriceFilter}>筛选</button>
        </div>
      </div>

      <div style={{ marginBottom: 12, color: '#666', fontSize: 14 }}>
        共 {total} 件物品
        {search && <span>，搜索: "{search}"</span>}
        {category !== '全部' && <span>，分类: {category}</span>}
        {building !== '全部' && <span>，楼栋: {building}</span>}
      </div>

      {loading ? (
        <div className="loading">加载中...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">&#128269;</div>
          <div className="empty-text">暂无物品，{user ? '快去发布第一件吧！' : '登录后发布你的闲置物品'}</div>
        </div>
      ) : (
        <div className="item-grid">
          {items.map(item => {
            const images = parseImages(item.images);
            return (
              <div key={item.id} className="item-card" onClick={() => navigate(`/item/${item.id}`)}>
                <img
                  className="item-image"
                  src={images[0] || 'https://via.placeholder.com/300x200/e8e8e8/999?text=暂无图片'}
                  alt={item.title}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x200/e8e8e8/999?text=暂无图片';
                  }}
                />
                <div className="item-info">
                  <div className="item-title">{item.title}</div>
                  <div className="item-price">¥{item.price}</div>
                  <div className="item-meta">
                    <div>
                      <span className="item-tag">{item.category}</span>
                      {item.building && <span className="item-tag">{item.building}</span>}
                    </div>
                    <span>{formatDate(item.updated_at)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
