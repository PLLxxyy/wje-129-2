import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { getToken, getMe, logout, User } from './api';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import PostItem from './pages/PostItem';
import EditItem from './pages/EditItem';
import ItemDetail from './pages/ItemDetail';
import ChatPage from './pages/ChatPage';
import Profile from './pages/Profile';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await getMe();
      setUser(data.user);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const handleAuth = (userData: User) => {
    setUser(userData);
    navigate('/');
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    navigate('/login');
  };

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  return (
    <>
      <header className="app-header">
        <h1 onClick={() => navigate('/')}>宿舍二手市场</h1>
        <nav className="nav-links">
          {user ? (
            <>
              <button onClick={() => navigate('/chat')}>消息</button>
              <button onClick={() => navigate('/post')}>发布</button>
              <button onClick={() => navigate('/profile')}>我的</button>
              <span className="user-info">{user.nickname}</span>
              <button onClick={handleLogout}>退出</button>
            </>
          ) : (
            <>
              <button onClick={() => navigate('/login')}>登录</button>
              <button onClick={() => navigate('/register')}>注册</button>
            </>
          )}
        </nav>
      </header>
      <Routes>
        <Route path="/login" element={
          user ? <Navigate to="/" /> : <Login onAuth={handleAuth} />
        } />
        <Route path="/register" element={
          user ? <Navigate to="/" /> : <Register onAuth={handleAuth} />
        } />
        <Route path="/" element={<Home user={user} />} />
        <Route path="/post" element={
          user ? <PostItem user={user} /> : <Navigate to="/login" />
        } />
        <Route path="/item/:id/edit" element={
          user ? <EditItem user={user} /> : <Navigate to="/login" />
        } />
        <Route path="/item/:id" element={<ItemDetail user={user} />} />
        <Route path="/chat" element={
          user ? <ChatPage user={user} /> : <Navigate to="/login" />
        } />
        <Route path="/chat/:chatId" element={
          user ? <ChatPage user={user} /> : <Navigate to="/login" />
        } />
        <Route path="/profile" element={
          user ? <Profile user={user} /> : <Navigate to="/login" />
        } />
      </Routes>
    </>
  );
}
