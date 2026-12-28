import { describe, expect, it } from 'vitest';
import { AccountDataTokenClaimsSchema, UsageAnswerSchema } from '../src/account-data.ts';
import { ActivityReportSchema, isActivityAction } from '../src/activity.ts';
import { CHANGE_EVENTS, LiveTopicSchema } from '../src/changes.ts';
import { NotificationInputSchema, NotificationNoticeSchema } from '../src/notifications.ts';
import { LOCALES } from '../src/preferences.ts';

const input = {
  accountId: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
  level: 'important' as const,
  messages: { en: { title: 'New email', body: '' }, fr: { title: 'Nouvel e-mail', body: '' } },
  path: '/inbox?id=1',
};

describe('a notification', () => {
  it('is written in English at least, in the platform’s languages only', () => {
    expect(NotificationInputSchema.parse(input)).toEqual(input);
    const only = (messages: object) =>
      NotificationInputSchema.safeParse({ ...input, messages }).success;
    expect(only({ en: input.messages.en })).toBe(true);
    expect(only({ fr: input.messages.fr })).toBe(false);
    expect(only({ ...input.messages, de: input.messages.en })).toBe(false);
  });

  it('may be written in every language of the platform', () => {
    const everyLocale = Object.fromEntries(LOCALES.map((locale) => [locale, input.messages.en]));
    expect(NotificationInputSchema.safeParse({ ...input, messages: everyLocale }).success).toBe(
      true,
    );
  });

  it('leads within its app', () => {
    const elsewhere = { ...input, path: '//evil.test' };
    expect(NotificationInputSchema.safeParse(elsewhere).success).toBe(false);
  });

  it('reaches pages as a notice of its app', () => {
    const notice = {
      id: 'n1',
      appId: 'mail',
      appName: 'Mail',
      iconUrl: 'https://mail.test/icon.svg',
      level: 'normal',
      title: 'New email',
      body: '',
      url: 'https://mail.test/inbox',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    expect(NotificationNoticeSchema.parse(notice)).toEqual(notice);
    expect(CHANGE_EVENTS.notification).toBe('notification');
  });
});

describe('the platform’s own topics', () => {
  it('include what is shared and what is used', () => {
    for (const topic of ['given-shares', 'usage']) {
      expect(LiveTopicSchema.safeParse(topic).success).toBe(false);
    }
  });
});

describe('activity', () => {
  it('says through whom it acted', () => {
    const report = { level: 'info', action: 'account:data-exported', viaAppId: 'artemis' };
    expect(ActivityReportSchema.parse(report)).toEqual(report);
    expect(isActivityAction('account:data-exported')).toBe(true);
  });
});

describe('account data', () => {
  it('is asked one kind at a time, and measured in bytes', () => {
    expect(AccountDataTokenClaimsSchema.safeParse({ sub: 'a', scope: 'trash' }).success).toBe(true);
    expect(AccountDataTokenClaimsSchema.safeParse({ sub: 'a', scope: 'all' }).success).toBe(false);
    expect(UsageAnswerSchema.safeParse({ bytes: -1, trashBytes: 0 }).success).toBe(false);
  });
});
