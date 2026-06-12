import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Profile from './Profile';
import * as api from '../api';

vi.mock('../api', () => ({
  getMyItems: vi.fn(),
  getBoughtItems: vi.fn(),
  updateItemStatus: vi.fn(),
  markItemSold: vi.fn(),
}));

const mockUser = {
  id: 1,
  username: 'test',
  nickname: '测试用户',
  building: '1号楼',
};

const mockMyItems = [
  {
    id: 1,
    user_id: 1,
    title: '我发布的物品A',
    category: '教材',
    description: '描述A',
    price: 10,
    images: '[]',
    building: '1号楼',
    status: 'active',
    sold_to: null,
    created_at: '2026-06-12T08:00:00',
    updated_at: new Date(Date.now() - 60 * 60 * 1000).toISOString().replace('Z', ''),
    seller_nickname: '测试用户',
  },
  {
    id: 2,
    user_id: 1,
    title: '我发布的物品B',
    category: '日用品',
    description: '描述B',
    price: 20,
    images: '[]',
    building: '1号楼',
    status: 'active',
    sold_to: null,
    created_at: '2026-06-12T09:00:00',
    updated_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().replace('Z', ''),
    seller_nickname: '测试用户',
  },
];

describe('Profile - 我的发布更新时间显示', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.getMyItems as vi.Mock).mockResolvedValue({ items: mockMyItems });
    (api.getBoughtItems as vi.Mock).mockResolvedValue({ items: [] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('我的发布列表显示「更新于 xxx」格式的时间', async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <Profile user={mockUser} />
        </MemoryRouter>
      );
    });

    expect(await screen.findByText('我发布的物品A')).toBeInTheDocument();
    const timeTexts = screen.getAllByText(/^更新于 /);
    expect(timeTexts.length).toBeGreaterThanOrEqual(2);
  });

  it('刚编辑的物品在我的发布中显示「更新于 刚刚」', async () => {
    const justEdited = {
      ...mockMyItems[0],
      updated_at: new Date(Date.now() - 1000).toISOString().replace('Z', ''),
    };
    (api.getMyItems as vi.Mock).mockResolvedValue({ items: [justEdited] });

    await act(async () => {
      render(
        <MemoryRouter>
          <Profile user={mockUser} />
        </MemoryRouter>
      );
    });

    expect(await screen.findByText('更新于 刚刚')).toBeInTheDocument();
  });

  it('我的发布列表中每个物品都显示更新时间', async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <Profile user={mockUser} />
        </MemoryRouter>
      );
    });

    await screen.findByText('我发布的物品A');
    const timeTexts = screen.getAllByText((content) => content.startsWith('更新于 '));
    expect(timeTexts.length).toBeGreaterThanOrEqual(2);
  });

  it('我的发布列表中每个物品都有编辑按钮', async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <Profile user={mockUser} />
        </MemoryRouter>
      );
    });

    await screen.findByText('我发布的物品A');
    const editButtons = screen.getAllByText('编辑');
    expect(editButtons.length).toBeGreaterThanOrEqual(2);
  });
});
