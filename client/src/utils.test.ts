import { describe, it, expect, beforeEach, vi } from 'vitest';
import { formatDate, parseImages } from './utils';

describe('utils', () => {
  describe('formatDate', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-06-12T12:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('1分钟以内显示「更新于 刚刚」', () => {
      const result = formatDate('2026-06-12T11:59:30');
      expect(result).toBe('更新于 刚刚');
    });

    it('30分钟显示「更新于 30分钟前」', () => {
      const result = formatDate('2026-06-12T11:30:00');
      expect(result).toBe('更新于 30分钟前');
    });

    it('59分钟显示「更新于 59分钟前」', () => {
      const result = formatDate('2026-06-12T11:01:00');
      expect(result).toBe('更新于 59分钟前');
    });

    it('1小时显示「更新于 1小时前」', () => {
      const result = formatDate('2026-06-12T11:00:00');
      expect(result).toBe('更新于 1小时前');
    });

    it('5小时显示「更新于 5小时前」', () => {
      const result = formatDate('2026-06-12T07:00:00');
      expect(result).toBe('更新于 5小时前');
    });

    it('23小时显示「更新于 23小时前」', () => {
      const result = formatDate('2026-06-11T13:00:00');
      expect(result).toBe('更新于 23小时前');
    });

    it('1天显示「更新于 1天前」', () => {
      const result = formatDate('2026-06-11T12:00:00');
      expect(result).toBe('更新于 1天前');
    });

    it('10天显示「更新于 10天前」', () => {
      const result = formatDate('2026-06-02T12:00:00');
      expect(result).toBe('更新于 10天前');
    });

    it('超过30天显示「更新于 日期」', () => {
      const result = formatDate('2026-05-01T12:00:00');
      expect(result).toMatch(/^更新于 /);
      expect(result.length).toBeGreaterThan('更新于 '.length);
    });

    it('所有输出都以「更新于」开头', () => {
      const cases = [
        '2026-06-12T11:59:30',
        '2026-06-12T11:30:00',
        '2026-06-12T07:00:00',
        '2026-06-11T12:00:00',
        '2026-05-01T12:00:00',
      ];
      for (const c of cases) {
        expect(formatDate(c)).toMatch(/^更新于 /);
      }
    });
  });

  describe('parseImages', () => {
    it('解析正常的JSON数组', () => {
      expect(parseImages('["a.jpg","b.jpg"]')).toEqual(['a.jpg', 'b.jpg']);
    });

    it('空数组返回空', () => {
      expect(parseImages('[]')).toEqual([]);
    });

    it('非法JSON返回空数组', () => {
      expect(parseImages('not json')).toEqual([]);
    });
  });
});
