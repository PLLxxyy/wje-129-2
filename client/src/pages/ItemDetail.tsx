import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getItem, startChat, updateItemStatus, markItemSold, Item, User } from '../api';

function parseImages(imagesStr: string): string[] {
  try {
    return JSON.parse(imagesStr);
  } catch {
    return [];
  }
}

interface Props {
  user: User | null;
}

export default function ItemDetail({ user }: Props) {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchItem = async () => {
      if (!id) return;
      try {
        const data = await getItem(id);
        setItem(data.item);
      } catch {
        setError('物品不存在');
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [id]);

  const handleWant = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!item) return;
    setActionLoading(true);
    try {
      const data = await startChat(item.id);
      navigate(`/chat/${data.chat.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!item) return;
    setActionLoading(true);
    try {
      const newStatus = item.status === 'active' ? 'inactive' : 'active';
      await updateItemStatus(item.id, newStatus);
      setItem({ ...item, status: newStatus });
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkSold = async () => {
    if (!item) return;
    setActionLoading(true);
    try {
      await markItemSold(item.id);
      setItem({ ...item, status: 'sold' });
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="loading">加载中...</div>;
  if (error && !item) return <div className="container"><div className="error-msg">{error}</div></div>;
  if (!item) return null;

  const images = parseImages(item.images);
  const isOwner = user && user.id === item.user_id;

  return (
    <div className="container detail-page">
      <button
        className="btn btn-outline btn-sm"
        style={{ marginBottom: 16 }}
        onClick={() => navigate('/')}
      >
        &larr; 返回列表
      </button>

      {images.length > 0 && images.map((img, idx) => (
        <img
          key={idx}
          className="detail-image"
          src={img}
          alt={item.title}
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/600x400/e8e8e8/999?text=暂无图片';
          }}
        />
      ))}

      {images.length === 0 && (
        <div className="detail-image" style={{
          height: 200,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#e8e8e8',
          borderRadius: 10,
          color: '#999',
          fontSize: 16
        }}>
          暂无图片
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <span className={`status-badge status-${item.status}`}>
            {item.status === 'active' ? '在售' : item.status === 'sold' ? '已售出' : '已下架'}
          </span>
          <span style={{ fontSize: 12, color: '#999' }}>
            {item.category} &middot; {item.building}
          </span>
        </div>

        <h1 className="detail-title">{item.title}</h1>
        <div className="detail-price">¥{item.price}</div>
        <p className="detail-desc">{item.description}</p>

        <div className="detail-seller">
          <div className="seller-avatar">
            {(item.seller_nickname || '匿')[0]}
          </div>
          <div>
            <div className="seller-name">{item.seller_nickname || '匿名用户'}</div>
            <div className="seller-building">{item.seller_building || ''}</div>
          </div>
        </div>

        {error && <div className="error-msg" style={{ marginBottom: 12 }}>{error}</div>}

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {!isOwner && item.status === 'active' && (
            <button
              className="btn btn-primary btn-lg"
              onClick={handleWant}
              disabled={actionLoading}
            >
              {actionLoading ? '处理中...' : '我想要'}
            </button>
          )}

          {isOwner && (
            <>
              {item.status !== 'sold' && (
                <>
                  <button
                    className="btn btn-outline"
                    onClick={() => navigate(`/item/${item.id}/edit`)}
                  >
                    编辑
                  </button>
                  <button
                    className={`btn ${item.status === 'active' ? 'btn-outline' : 'btn-success'}`}
                    onClick={handleToggleStatus}
                    disabled={actionLoading}
                  >
                    {item.status === 'active' ? '下架' : '重新上架'}
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={handleMarkSold}
                    disabled={actionLoading}
                  >
                    标记已售出
                  </button>
                </>
              )}
              {item.status === 'sold' && (
                <span style={{ color: '#999', fontSize: 14 }}>该物品已售出</span>
              )}
            </>
          )}

          {!user && item.status === 'active' && (
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/login')}>
              登录后购买
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
