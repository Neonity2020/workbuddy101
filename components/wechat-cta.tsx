'use client';

import { useCopyButton } from 'fumadocs-ui/utils/use-copy-button';
import { Check, Copy, MessageCircleMore } from 'lucide-react';

export const WECHAT_ACCOUNT = '认知凤凰社';

async function copyAccountName() {
  try {
    await navigator.clipboard.writeText(WECHAT_ACCOUNT);
  } catch {
    const input = document.createElement('textarea');
    input.value = WECHAT_ACCOUNT;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
  }
}

export function WechatCta({ compact = false }: { compact?: boolean }) {
  const [checked, onClick] = useCopyButton(copyAccountName);

  return (
    <aside className="rounded-xl border border-fd-primary/25 bg-fd-card/70 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-fd-primary/10 text-fd-primary">
            <MessageCircleMore className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wider text-fd-primary uppercase">
              微信公众号
            </p>
            <h3 className="mt-1 text-base font-semibold text-fd-foreground">
              关注「{WECHAT_ACCOUNT}」
            </h3>
            {!compact && (
              <p className="mt-1.5 text-xs leading-6 text-fd-muted-foreground">
                更多 WorkBuddy 生态实践、效率方法与案例复盘，会在公众号同步更新。在微信搜索公众号名称即可找到我们。
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClick}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-fd-border bg-fd-background px-3.5 text-xs font-medium text-fd-foreground transition hover:border-fd-primary/50 hover:text-fd-primary"
        >
          {checked ? <Check className="size-3.5 text-fd-primary" /> : <Copy className="size-3.5" />}
          {checked ? '已复制名称' : '复制公众号名称'}
        </button>
      </div>
    </aside>
  );
}
