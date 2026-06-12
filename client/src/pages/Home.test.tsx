import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';
import * as api from '../api';

vi.mock('../api', () => ({
  getItems: vi.fn(),
}));

const mockItems = [
  {
    id: 1,
    user_id: 1,
    title: '测试物品A',
    category: '教材',
    description: '描述A',
    price: 10,
    images: '[]',
    building: '1号楼',
    status: 'active',
    sold_to: null,
    created_at: '2026-06-12T10:00:00',
    updated_at: new Date(Date.now() - 60 * 1000).toISOString().replace('Z', ''),
    seller_nickname: '卖家A',
  },
  {
    id: 2,
    user_id: 2,
    title: '测试物品B',
    category: '电子产品',
    description: '描述B',
    price: 20,
    images: '[]',
    building: '2号楼',
    status: 'active',
    sold_to: null,
    created_at: '2026-06-12T09:00:00',
    updated_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().replace('Z', ''),
    seller_nickname: '卖家B',
  },
];

describe('Home - 列表更新时间显示', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.getItems as vi.Mock).mockResolvedValue({
      items: mockItems,
      total: 2,
      page: 1,
      pageSize: 20,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('首页列表卡片显示「更新于 xxx」格式的时间', async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <Home user={null} />
        </MemoryRouter>
      );
    });

    expect(await screen.findByText('测试物品A')).toBeInTheDocument();
    const timeTexts = screen.getAllByText(/^更新于 /);
    expect(timeTexts.length).toBeGreaterThanOrEqual(2);
  });

  it('刚编辑的物品显示「更新于 刚刚」', async () => {
    const justUpdated = {
      ...mockItems[0],
      updated_at: new Date(Date.now() - 1000).toISOString().replace('Z', ''),
    };
    (api.getItems as vi.Mock).mockResolvedValue({
      items: [justUpdated],
      total: 1,
      page: 1,
      pageSize: 20,
    });

    await act(async () => {
      render(
        <MemoryRouter>
          <Home user={null} />
        </MemoryRouter>
      );
    });

    expect(await screen.findByText('更新于 刚刚')).toBeInTheDocument();
  });

  it('列表中每个物品卡片都以「更新于」开头显示时间', async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <Home user={null} />
        </MemoryRouter>
      );
    });

    await screen.findByText('测试物品A');
    const timeTexts = screen.getAllByText((content) => content.startsWith('更新于 '));
    expect(timeTexts.length).toBeGreaterThanOrEqual(2);
  });
});
