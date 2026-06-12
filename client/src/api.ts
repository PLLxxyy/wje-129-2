const BASE = '/api';

export interface User {
  id: number;
  username: string;
  nickname: string;
  building: string;
  avatar?: string;
}

export interface Item {
  id: number;
  user_id: number;
  title: string;
  category: string;
  description: string;
  price: number;
  images: string;
  building: string;
  status: string;
  sold_to: number | null;
  created_at: string;
  updated_at: string;
  seller_nickname?: string;
  seller_building?: string;
  seller_username?: string;
}

export interface Chat {
  id: number;
  item_id: number;
  buyer_id: number;
  seller_id: number;
  created_at: string;
  item_title?: string;
  item_price?: number;
  item_images?: string;
  item_status?: string;
  seller_nickname?: string;
  buyer_nickname?: string;
  last_message?: string;
  last_message_time?: string;
}

export interface Message {
  id: number;
  chat_id: number;
  sender_id: number;
  content: string;
  created_at: string;
  sender_nickname?: string;
}

function getToken(): string | null {
  return localStorage.getItem('token');
}

function setToken(token: string): void {
  localStorage.setItem('token', token);
}

function removeToken(): void {
  localStorage.removeItem('token');
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${url}`, {
    ...options,
    headers
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || '请求失败');
  }

  return data as T;
}

// Auth
export async function login(username: string, password: string) {
  const data = await request<{ token: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  });
  setToken(data.token);
  return data;
}

export async function register(username: string, password: string, nickname: string, building: string) {
  const data = await request<{ token: string; user: User }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password, nickname, building })
  });
  setToken(data.token);
  return data;
}

export async function getMe() {
  return request<{ user: User }>('/auth/me');
}

export function logout() {
  removeToken();
}

// Items
export async function getItems(params: {
  category?: string;
  building?: string;
  minPrice?: string;
  maxPrice?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams();
  if (params.category) query.set('category', params.category);
  if (params.building) query.set('building', params.building);
  if (params.minPrice) query.set('minPrice', params.minPrice);
  if (params.maxPrice) query.set('maxPrice', params.maxPrice);
  if (params.search) query.set('search', params.search);
  if (params.page) query.set('page', String(params.page));
  if (params.pageSize) query.set('pageSize', String(params.pageSize));

  const qs = query.toString();
  return request<{ items: Item[]; total: number; page: number; pageSize: number }>(`/items${qs ? '?' + qs : ''}`);
}

export async function getItem(id: string | number) {
  return request<{ item: Item }>(`/items/${id}`);
}

export async function createItem(data: {
  title: string;
  category: string;
  description: string;
  price: number;
  images: string[];
  building?: string;
}) {
  return request<{ message: string; item: Item }>('/items', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export async function updateItem(id: number, data: {
  title: string;
  category: string;
  description: string;
  price: number;
  images: string[];
  building?: string;
}) {
  return request<{ message: string; item: Item }>(`/items/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

export async function updateItemStatus(id: number, status: string) {
  return request<{ message: string; status: string }>(`/items/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  });
}

export async function markItemSold(id: number, buyerId?: number) {
  return request<{ message: string }>(`/items/${id}/sold`, {
    method: 'PUT',
    body: JSON.stringify({ buyerId })
  });
}

export async function getMyItems() {
  return request<{ items: Item[] }>('/items/user/mine');
}

export async function getBoughtItems() {
  return request<{ items: Item[] }>('/items/user/bought');
}

// Chat
export async function startChat(itemId: number) {
  return request<{ chat: Chat }>('/chat/start', {
    method: 'POST',
    body: JSON.stringify({ itemId })
  });
}

export async function getChats() {
  return request<{ chats: Chat[] }>('/chat/list');
}

export async function getMessages(chatId: number) {
  return request<{ messages: Message[]; chat: Chat; item: Item }>(`/chat/${chatId}/messages`);
}

export async function sendMessage(chatId: number, content: string) {
  return request<{ message: Message }>(`/chat/${chatId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content })
  });
}

export { getToken, setToken, removeToken };
