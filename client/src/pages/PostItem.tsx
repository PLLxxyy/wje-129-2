import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createItem, User } from '../api';

const CATEGORIES = ['教材', '电子产品', '日用品', '家具', '衣物', '其他'];

interface Props {
  user: User;
}

export default function PostItem({ user }: Props) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('教材');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('请输入标题');
      return;
    }
    if (!description.trim()) {
      setError('请输入描述');
      return;
    }
    if (!price || Number(price) < 0) {
      setError('请输入有效价格');
      return;
    }

    setLoading(true);
    try {
      const images: string[] = [];
      if (imageUrl.trim()) {
        images.push(imageUrl.trim());
      }
      await createItem({
        title: title.trim(),
        category,
        description: description.trim(),
        price: Number(price),
        images,
        building: user.building
      });
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : '发布失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 600 }}>
      <h2 className="page-title">发布闲置物品</h2>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>物品标题 *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="例如：高等数学课本第七版"
              maxLength={50}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>分类 *</label>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>价格（元）*</label>
            <input
              type="number"
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder="0"
              min="0"
              step="1"
            />
          </div>

          <div className="form-group">
            <label>物品描述 *</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="描述物品的状况、使用时长等信息..."
              rows={5}
              maxLength={500}
            />
            <div style={{ textAlign: 'right', fontSize: 12, color: '#999', marginTop: 4 }}>
              {description.length}/500
            </div>
          </div>

          <div className="form-group">
            <label>图片链接（可选）</label>
            <input
              type="url"
              value={imageUrl}
              onChange={e => setImageUrl(e.target.value)}
              placeholder="粘贴图片URL地址"
            />
            {imageUrl && (
              <div style={{ marginTop: 8 }}>
                <img
                  src={imageUrl}
                  alt="预览"
                  style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>

          <div className="form-group">
            <label>所在楼栋</label>
            <input
              type="text"
              value={user.building}
              disabled
              style={{ background: '#f5f5f5', color: '#999' }}
            />
          </div>

          {error && <div className="error-msg">{error}</div>}

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? '发布中...' : '发布物品'}
            </button>
            <button type="button" className="btn btn-outline btn-lg" onClick={() => navigate('/')}>
              取消
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
