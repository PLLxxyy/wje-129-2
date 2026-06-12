import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyItems, getBoughtItems, updateItemStatus, markItemSold, Item, User } from '../api';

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
  user: User;
}

export default function Profile({ user }: Props) {
  const [tab, setTab] = useState<'mine' | 'bought'>('mine');
  const [myItems, setMyItems] = useState<Item[]>([]);
  const [boughtItems, setBoughtItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (tab === 'mine') {
          const data = await getMyItems();
          setMyItems(data.items);
        } else {
          const data = await getBoughtItems();
          setBoughtItems(data.items);
        }
      } catch (err) {
        console.error('Failed to fetch profile data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [tab]);

  const handleToggleStatus = async (item: Item) => {
    try {
      const newStatus = item.status === 'active' ? 'inactive' : 'active';
      await updateItemStatus(item.id, newStatus);
      setMyItems(prev =>
        prev.map(i => i.id === item.id ? { ...i, status: newStatus } : i)
      );
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleMarkSold = async (item: Item) => {
    try {
      await markItemSold(item.id);
      setMyItems(prev =>
        prev.map(i => i.id === item.id ? { ...i, status: 'sold' } : i)
      );
    } catch (err) {
      console.error('Failed to mark sold:', err);
    }
  };

  const items = tab === 'mine' ? myItems : boughtItems;

  return (
    <div className="container">
      {/* User info card */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
        <div style={{
          width: 60,
          height: 60,
          borderRadius: '50%',
          background: '#1a73e8',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 24,
          fontWeight: 600
        }}>
          {user.nickname[0]}
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>{user.nickname}</div>
          <div style={{ fontSize: 13, color: '#999', marginTop: 4 }}>
            @{user.username} &middot; {user.building || '未设置楼栋'}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="profile-tabs">
        <button className={tab === 'mine' ? 'active' : ''} onClick={() => setTab('mine')}>
          我发布的 ({myItems.length})
        </button>
        <button className={tab === 'bought' ? 'active' : ''} onClick={() => setTab('bought')}>
          我买到的 ({boughtItems.length})
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="loading">加载中...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">{tab === 'mine' ? '&#128230;' : '&#128717;'}</div>
          <div className="empty-text">
            {tab === 'mine' ? '还没有发布物品，去发布一件吧' : '还没有购买记录'}
          </div>
          {tab === 'mine' && (
            <button
              className="btn btn-primary"
              style={{ marginTop: 16 }}
              onClick={() => navigate('/post')}
            >
              发布物品
            </button>
          )}
        </div>
      ) : (
        <div className="item-grid">
          {items.map(item => {
            const images = parseImages(item.images);
            return (
              <div key={item.id} className="item-card" style={{ position: 'relative' }}>
                <div onClick={() => navigate(`/item/${item.id}`)}>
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
                      <span className={`status-badge status-${item.status}`}>
                        {item.status === 'active' ? '在售' : item.status === 'sold' ? '已售出' : '已下架'}
                      </span>
                      <span>{formatDate(item.updated_at)}</span>
                    </div>
                  </div>
                </div>

                {/* Action buttons for "my items" tab */}
                {tab === 'mine' && item.status !== 'sold' && (
                  <div style={{ padding: '8px 16px 12px', display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/item/${item.id}/edit`);
                      }}
                    >
                      编辑
                    </button>
                    <button
                      className={`btn btn-sm ${item.status === 'active' ? 'btn-outline' : 'btn-success'}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStatus(item);
                      }}
                    >
                      {item.status === 'active' ? '下架' : '上架'}
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkSold(item);
                      }}
                    >
                      已售出
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
