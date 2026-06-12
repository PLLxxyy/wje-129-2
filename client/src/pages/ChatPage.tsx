import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getChats, getMessages, sendMessage, Chat, Message, Item, User } from '../api';

interface Props {
  user: User;
}

export default function ChatPage({ user }: Props) {
  const { chatId } = useParams<{ chatId: string }>();
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const [currentItem, setCurrentItem] = useState<Item | null>(null);
  const [inputText, setInputText] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Load chat list
  useEffect(() => {
    const fetchChats = async () => {
      try {
        const data = await getChats();
        setChats(data.chats);
      } catch (err) {
        console.error('Failed to fetch chats:', err);
      } finally {
        setLoadingChats(false);
      }
    };
    fetchChats();
  }, []);

  // Load messages when chatId changes
  const loadMessages = useCallback(async () => {
    if (!chatId) {
      setCurrentChat(null);
      setMessages([]);
      setCurrentItem(null);
      return;
    }

    setLoadingMessages(true);
    try {
      const data = await getMessages(Number(chatId));
      setMessages(data.messages);
      setCurrentChat(data.chat);
      setCurrentItem(data.item);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, [chatId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || !chatId || sending) return;
    setSending(true);
    try {
      const data = await sendMessage(Number(chatId), inputText.trim());
      setMessages(prev => [...prev, data.message]);
      setInputText('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getOtherName = (chat: Chat) => {
    if (chat.buyer_id === user.id) {
      return chat.seller_nickname || '卖家';
    }
    return chat.buyer_nickname || '买家';
  };

  const formatTime = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'Z');
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="container">
      <div className="chat-container">
        {/* Sidebar */}
        <div className="chat-sidebar">
          <div style={{ padding: '14px 16px', fontWeight: 600, fontSize: 15, borderBottom: '1px solid #eee' }}>
            聊天列表
          </div>
          {loadingChats ? (
            <div className="loading" style={{ padding: 20 }}>加载中...</div>
          ) : chats.length === 0 ? (
            <div className="empty-state" style={{ padding: 30 }}>
              <div className="empty-text" style={{ fontSize: 13 }}>暂无聊天</div>
            </div>
          ) : (
            chats.map(chat => (
              <div
                key={chat.id}
                className={`chat-item ${Number(chatId) === chat.id ? 'active' : ''}`}
                onClick={() => navigate(`/chat/${chat.id}`)}
              >
                <div className="chat-title">{chat.item_title || '物品'}</div>
                <div style={{ fontSize: 12, color: '#1a73e8', marginBottom: 4 }}>
                  {getOtherName(chat)} &middot; ¥{chat.item_price}
                  {chat.item_status === 'sold' && <span style={{ color: '#999' }}> (已售)</span>}
                </div>
                <div className="chat-preview">
                  {chat.last_message || '暂无消息'}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Main chat area */}
        <div className="chat-main">
          {!chatId ? (
            <div className="empty-state">
              <div className="empty-icon">&#128172;</div>
              <div className="empty-text">选择一个聊天开始对话</div>
            </div>
          ) : (
            <>
              <div className="chat-header">
                <div>
                  <div>{currentItem?.title || '聊天'}</div>
                  <div style={{ fontSize: 12, color: '#999', fontWeight: 400 }}>
                    {currentItem && `¥${currentItem.price}`}
                    {currentChat && ` &middot; ${getOtherName(currentChat)}`}
                  </div>
                </div>
                {currentItem && (
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => navigate(`/item/${currentItem.id}`)}
                  >
                    查看物品
                  </button>
                )}
              </div>

              <div className="chat-messages">
                {loadingMessages ? (
                  <div className="loading">加载消息中...</div>
                ) : messages.length === 0 ? (
                  <div className="empty-state" style={{ padding: 30 }}>
                    <div className="empty-text" style={{ fontSize: 13 }}>还没有消息，打个招呼吧</div>
                  </div>
                ) : (
                  messages.map(msg => (
                    <div key={msg.id} className={`chat-message ${msg.sender_id === user.id ? 'mine' : 'other'}`}>
                      <div>{msg.content}</div>
                      <div className="msg-time">
                        {msg.sender_nickname && msg.sender_id !== user.id && (
                          <span>{msg.sender_nickname} &middot; </span>
                        )}
                        {formatTime(msg.created_at)}
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="chat-input-area">
                <input
                  type="text"
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="输入消息..."
                />
                <button
                  className="btn btn-primary"
                  onClick={handleSend}
                  disabled={sending || !inputText.trim()}
                >
                  发送
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
